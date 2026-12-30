import { isCanonicalFamilyNumber, validateCreateFamilyFields } from '../../../modules/registration/domain/family-types.ts';
import { isUuidV7, isValidIsoCalendarDate } from '../../../modules/shared/identifier-and-date-validation.ts';

export class RegistrationError extends Error {
  readonly status: number;
  readonly code: string | undefined;
  readonly fields: readonly string[];
  constructor(status: number, message: string, code?: string, fields: readonly string[] = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid registration response.');
  return Object.fromEntries(Object.entries(value));
}

function text(value: unknown) {
  if (typeof value !== 'string') throw new Error('Invalid registration field.');
  return value;
}

function nullable(value: unknown) {
  return value === null ? null : text(value);
}

function entityId(value: unknown) {
  if (!isUuidV7(value)) throw new Error('Expected a UUIDv7 entity identifier.');
  return value;
}

function readFamily(value: unknown) {
  const row = record(value);
  const number = text(row.number);
  const createdAt = text(row.createdAt);
  if (!isValidIsoCalendarDate(createdAt.split('T')[0]) || !createdAt.includes('T') || !Number.isFinite(Date.parse(createdAt))) {
    throw new Error('Invalid family creation timestamp.');
  }
  if (!isCanonicalFamilyNumber(number) ||
      (row.locationType !== null && row.locationType !== 'URBAN' && row.locationType !== 'RURAL')) {
    throw new Error('Invalid family response.');
  }
  return {
    id: entityId(row.id), number, name: nullable(row.name), address: nullable(row.address),
    neighborhood: nullable(row.neighborhood), postalCode: nullable(row.postalCode), phone: nullable(row.phone),
    locationType: row.locationType,
  };
}

export type Family = ReturnType<typeof readFamily>;

function readMember(value: unknown, familyId: string) {
  const row = record(value);
  if (!Array.isArray(row.familyLinks)) throw new Error('Missing family links.');
  const links = row.familyLinks.map(record).filter((link) => link.familyId === familyId);
  if (!links.length) throw new Error('Missing family reference.');
  return {
    id: entityId(row.id), name: text(row.name),
    links: links.map((link) => ({
      id: entityId(link.id), start: text(link.startDate), end: nullable(link.endDate), kinship: nullable(link.kinship),
    })),
  };
}

export interface Page<T> {
  items: T[];
  page: number;
  totalPages: number;
}

export type Member = ReturnType<typeof readMember>;

function readPage<T>(body: Record<string, unknown>, parse: (item: unknown) => T): Page<T> {
  if (!Array.isArray(body.items) || typeof body.page !== 'number' || typeof body.totalPages !== 'number') {
    throw new Error('Invalid registration page.');
  }
  return { items: body.items.map(parse), page: body.page, totalPages: body.totalPages };
}

function registrationFailure(status: number, body: Record<string, unknown>, path: string) {
  const code = typeof body.code === 'string' ? body.code : undefined;
  if (status === 409 && code === 'DUPLICATE_RESOURCE') {
    if (path === 'families') {
      return new RegistrationError(status, 'Conflito no cadastro da família. Consulte os registros antes de tentar novamente.', code);
    }
    if (path === 'persons') {
      return new RegistrationError(status, 'CPF já cadastrado. Confira o CPF informado antes de continuar.', code, ['cpf']);
    }
  }
  if (status === 422 && code === 'VALIDATION_FAILED' && Array.isArray(body.errors) && body.errors.length) {
    const issues = body.errors.map(record);
    const fields = issues.map((issue) => text(issue.field));
    const message = issues.map((issue) => issue.field === 'cpf' && issue.code === 'REQUIRED_FIELD'
      ? 'O CPF próprio é obrigatório. Informe os 11 dígitos.'
      : text(issue.message)).join(' ');
    return new RegistrationError(status, message, code, fields);
  }
  return new RegistrationError(status, 'Não foi possível concluir a operação. Confira os dados e tente novamente.', code);
}

async function request(path: string, options: RequestInit = {}) {
  const response = await fetch('/api/v1/' + path, { credentials: 'same-origin', cache: 'no-store', ...options });
  if (response.status === 401 || response.status === 403) throw new RegistrationError(response.status, 'Acesso não permitido');
  const body = record(await response.json());
  if (!response.ok) throw registrationFailure(response.status, body, path);
  if (options.method === 'POST' && response.status !== 201) throw new Error('Unconfirmed registration.');
  return body;
}

export async function searchFamilies(term: string, page: number) {
  const field = /^FAM-\d+$/i.test(term) ? 'number' : 'search';
  const query = new URLSearchParams({ [field]: term, page: String(page) });
  return readPage(await request('families?' + query), readFamily);
}

export async function listMembers(familyId: string, page: number) {
  const query = new URLSearchParams({ familyId, page: String(page) });
  return readPage(await request('persons?' + query), (item) => readMember(item, familyId));
}

function confirmFamily(saved: Record<string, unknown>, payload: Record<string, unknown>) {
  const family = readFamily(saved);
  const expected = validateCreateFamilyFields(payload);
  if (family.name !== expected.name || family.address !== expected.address ||
      family.neighborhood !== expected.neighborhood || family.postalCode !== expected.postalCode ||
      family.phone !== expected.phone || family.locationType !== expected.locationType) {
    throw new Error('Inconsistent family registration confirmation.');
  }
  return family;
}

function confirmPerson(saved: Record<string, unknown>, familyId: string, fields: Record<string, FormDataEntryValue>) {
  const link = record(saved.familyLink);
  const birthDate = nullable(saved.birthDate);
  const name = text(saved.name);
  entityId(saved.id);
  entityId(link.id);
  if (link.familyId !== familyId ||
      !isValidIsoCalendarDate(link.startDate) || link.startDate !== fields.linkStartDate || link.endDate !== null ||
      link.kinship !== (text(fields.kinship).trim() || null) ||
      !name || name !== text(fields.name).trim() || birthDate !== (fields.birthDate || null) ||
      saved.birthDateUnknown !== (birthDate === null)) {
    throw new Error('Inconsistent person registration confirmation.');
  }
  return { kind: 'person', birthDate, name } as const;
}

export type SavedRegistration = Awaited<ReturnType<typeof saveRegistration>>;

export async function saveRegistration(
  familyId: string | null, fields: Record<string, FormDataEntryValue>, key: string, csrf: string | null,
) {
  if (!csrf) throw new RegistrationError(401, 'Sessão expirada.');
  const payload = familyId === null
    ? { ...fields, locationType: fields.locationType || null }
    : { ...fields, familyId };
  const saved = await request(familyId === null ? 'families' : 'persons', {
    method: 'POST', body: JSON.stringify(payload),
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key, 'X-CSRF-Token': csrf },
  });
  if (familyId === null) return { kind: 'family', family: confirmFamily(saved, payload) } as const;
  return confirmPerson(saved, familyId, fields);
}

export async function getPerson(id: string) {
  const row = await request('persons/' + encodeURIComponent(id));
  if (entityId(row.id) !== id) throw new Error('Unexpected person identifier.');
  return {
    id, birthDate: nullable(row.birthDate), phone: nullable(row.phone),
    occupation: nullable(row.occupation), educationLevel: nullable(row.educationLevel),
    documentId: nullable(row.documentId), sex: nullable(row.sex),
  };
}
