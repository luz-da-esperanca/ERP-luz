import { REGISTRATION_TEXT_LIMIT } from './registration-limits.ts';
import { validationFailedError, type FieldValidationError } from '../../shared/errors.ts';
import { isUuidV4OrV7, isValidIsoCalendarDate } from '../../shared/identifier-and-date-validation.ts';
import { readOptionalText, readPhone } from './registration-fields.ts';

export interface PersonFields {
  readonly name: string;
  readonly birthDate: string | null;
  readonly sex: string | null;
  readonly documentId: string | null;
  readonly occupation: string | null;
  readonly educationLevel: string | null;
  readonly phone: string | null;
}

export interface FamilyLink {
  readonly id: string;
  readonly familyId: string;
  readonly kinship: string | null;
  readonly startDate: string;
  readonly endDate: string | null;
}

export interface NewPerson extends PersonFields {
  readonly id: string;
  readonly cpf: string;
  readonly createdAt: string;
  readonly familyLink: FamilyLink;
}

function cpfCheckDigit(prefix: string): number {
  const sum = [...prefix].reduce((total, digit, index) =>
    total + Number(digit) * (prefix.length + 1 - index), 0);
  const remainder = sum % 11;
  return remainder < 2 ? 0 : 11 - remainder;
}

function normalizeCpf(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!/^(?:\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/.test(text)) return null;
  const digits = text.replace(/[.-]/g, '');
  if (/^(\d)\1{10}$/.test(digits)) return null;
  if (cpfCheckDigit(digits.slice(0, 9)) !== Number(digits[9])) return null;
  if (cpfCheckDigit(digits.slice(0, 10)) !== Number(digits[10])) return null;
  return digits;
}

function isBlank(value: unknown): boolean {
  return value === undefined || value === null || (typeof value === 'string' && !value.trim());
}

export function validatePerson(input: Record<string, unknown>, today: string) {
  const errors: FieldValidationError[] = [];
  const name = readOptionalText(input.name, 'name', REGISTRATION_TEXT_LIMIT, errors);
  if (isBlank(input.name)) errors.push({ field: 'name', code: 'REQUIRED_FIELD', message: 'Informe o nome.' });
  const cpf = normalizeCpf(input.cpf);
  if (!cpf) errors.push({
    field: 'cpf', code: isBlank(input.cpf) ? 'REQUIRED_FIELD' : 'INVALID_FORMAT',
    message: 'Informe um CPF próprio válido com 11 dígitos.',
  });
  const familyId = isUuidV4OrV7(input.familyId) ? input.familyId.toLowerCase() : null;
  if (!familyId) errors.push({
    field: 'familyId', code: isBlank(input.familyId) ? 'REQUIRED_FIELD' : 'INVALID_FORMAT',
    message: 'Selecione uma família.',
  });
  const startDate = isValidIsoCalendarDate(input.linkStartDate) ? input.linkStartDate : null;
  if (!startDate || startDate > today) errors.push({
    field: 'linkStartDate', code: isBlank(input.linkStartDate) ? 'REQUIRED_FIELD' : 'INVALID_FORMAT',
    message: 'Informe uma data de início válida até hoje.',
  });
  const birthDate = isValidIsoCalendarDate(input.birthDate) ? input.birthDate : null;
  if (!isBlank(input.birthDate) && (!birthDate || birthDate > today || (startDate && birthDate > startDate))) {
    errors.push({ field: 'birthDate', code: 'INVALID_FORMAT', message: 'Confira o nascimento e a data de início do vínculo.' });
  }

  const kinship = readOptionalText(input.kinship, 'kinship', REGISTRATION_TEXT_LIMIT, errors);
  const optional = {
    sex: readOptionalText(input.sex, 'sex', REGISTRATION_TEXT_LIMIT, errors),
    documentId: readOptionalText(input.documentId, 'documentId', REGISTRATION_TEXT_LIMIT, errors),
    occupation: readOptionalText(input.occupation, 'occupation', REGISTRATION_TEXT_LIMIT, errors),
    educationLevel: readOptionalText(input.educationLevel, 'educationLevel', REGISTRATION_TEXT_LIMIT, errors),
    phone: readPhone(input.phone, errors),
  };
  if (errors.length || !cpf || !familyId || !name || !startDate) throw validationFailedError(errors);
  return { cpf, fields: { name, birthDate, ...optional }, link: { familyId, startDate, kinship } };
}
