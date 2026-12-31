import { randomUUID } from 'node:crypto';
import { expect, it, onTestFinished } from 'vitest';
import { createApp } from '../../../src/server/app.ts';
import { InMemoryAuditTrail } from '../../../src/modules/shared/infrastructure/in-memory-audit-and-idempotency.ts';
import type { AccessProfile } from '../../../src/modules/access/domain/access-types.ts';

const ACTOR_ID = '01963000-0000-7000-8000-000000000401';
const clock = () => new Date('2026-10-26T15:00:00.000Z');

interface FamilyResponse {
  readonly id: string;
  readonly number: string;
  readonly name: string | null;
  readonly address: string | null;
  readonly neighborhood: string | null;
  readonly postalCode: string | null;
  readonly locationType: string | null;
  readonly phone: string | null;
  readonly createdAt: string;
}

async function setup(profiles: readonly AccessProfile[] = ['SOCIAL_ASSISTANCE']) {
  const auditTrail = new InMemoryAuditTrail(clock);
  const app = createApp({ checkDatabase: async () => {}, clock, auditTrail, seedUsers: [{
    id: ACTOR_ID, loginIdentifier: 'synthetic-family', displayName: 'Synthetic Family Registrar',
    password: 'SyntheticPassword!123', profiles,
  }] });
  onTestFinished(() => app.close());
  const login = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: {
    loginIdentifier: 'synthetic-family', password: 'SyntheticPassword!123',
  } });
  expect(login.statusCode).toBe(200);
  const headers = { authorization: `Bearer ${login.json<{ sessionToken: string }>().sessionToken}` };
  const create = (payload: Record<string, unknown>, key = randomUUID()) => app.inject({
    method: 'POST', url: '/api/v1/families', headers: { ...headers, 'idempotency-key': key }, payload,
  });
  return { app, headers, create, auditTrail };
}

it('creates a family, stores it and exposes it again through the protected registration API (RF-CAD-01)', async () => {
  const { app, headers, create, auditTrail } = await setup();

  const response = await create({
    name: '  Família dos Santos  ',
    address: 'Rua das Flores, 120',
    neighborhood: 'Jardim Esperança',
    postalCode: '69000000',
    locationType: 'URBAN',
    phone: '(92) 98888-7777',
  });

  expect(response.statusCode).toBe(201);
  const family = response.json<FamilyResponse>();
  expect(family).toMatchObject({
    number: 'FAM-000001',
    name: 'Família dos Santos',
    address: 'Rua das Flores, 120',
    neighborhood: 'Jardim Esperança',
    postalCode: '69000-000',
    locationType: 'URBAN',
    phone: '(92) 98888-7777',
  });
  expect(Object.keys(family).sort()).toEqual([
    'address', 'createdAt', 'id', 'locationType', 'name', 'neighborhood', 'number', 'phone', 'postalCode',
  ]);

  const retrieved = await app.inject({ method: 'GET', url: `/api/v1/families/${family.id}`, headers });
  expect(retrieved.json()).toEqual(family);

  const listed = await app.inject({ method: 'GET', url: '/api/v1/families?page=1&pageSize=10', headers });
  expect(listed.json()).toMatchObject({ items: [family], page: 1, pageSize: 10, totalItems: 1, totalPages: 1 });

  expect(await auditTrail.listByEntity('FAMILY', family.id)).toMatchObject([
    { actorId: ACTOR_ID, action: 'CREATE', after: family },
  ]);
});

it('looks a family up by its stable number and by name without inventing absent contact data', async () => {
  const { app, headers, create } = await setup();
  const created = await create({ name: 'Família dos Santos' });
  await create({ name: 'Família Oliveira' }, randomUUID());
  expect(created.statusCode).toBe(201);
  expect(created.json()).toMatchObject({
    number: 'FAM-000001',
    name: 'Família dos Santos',
    address: null,
    neighborhood: null,
    postalCode: null,
    locationType: null,
    phone: null,
  });

  const byNumber = await app.inject({ method: 'GET', url: '/api/v1/families/number/FAM-000001', headers });
  expect(byNumber.statusCode).toBe(200);
  expect(byNumber.json()).toMatchObject({ number: 'FAM-000001', name: 'Família dos Santos' });

  const unknownNumber = await app.inject({ method: 'GET', url: '/api/v1/families/number/FAM-999999', headers });
  expect(unknownNumber.statusCode).toBe(404);

  const byName = await app.inject({ method: 'GET', url: '/api/v1/families?search=oliveira', headers });
  expect(byName.json()).toMatchObject({ totalItems: 1, items: [{ number: 'FAM-000002', name: 'Família Oliveira' }] });

  const byExactNumber = await app.inject({ method: 'GET', url: '/api/v1/families?number=fam-000001', headers });
  expect(byExactNumber.json()).toMatchObject({ totalItems: 1, items: [{ number: 'FAM-000001' }] });
});

it('rejects unauthenticated, unauthorized and malformed family requests at the HTTP boundary', async () => {
  const { app, headers, create } = await setup();

  const unauthenticated = await app.inject({ method: 'POST', url: '/api/v1/families', payload: { name: 'Sem sessão' } });
  expect(unauthenticated.statusCode).toBe(401);

  const forbidden = await setup(['BAZAR']);
  expect((await forbidden.create({ name: 'Família Bazar' })).statusCode).toBe(403);
  expect((await forbidden.app.inject({
    method: 'GET', url: '/api/v1/families', headers: forbidden.headers,
  })).statusCode).toBe(403);

  const withoutKey = await app.inject({
    method: 'POST', url: '/api/v1/families', headers, payload: { name: 'Sem chave' },
  });
  expect(withoutKey.statusCode).toBe(400);

  expect((await create({ name: 'Família Extra', unknownField: 'x' })).statusCode).toBe(400);
  expect((await create({ locationType: 'SUBURBAN' })).statusCode).toBe(422);
  expect((await create({ postalCode: '69000' })).statusCode).toBe(422);
  expect((await create({ phone: 'abc' })).statusCode).toBe(422);
  expect((await create({ name: 'x'.repeat(151) })).statusCode).toBe(422);
});

it('rejects phone numbers with no digits or embedded control characters', async () => {
  const { create } = await setup();
  for (const phone of ['--------', '1234\n5678', '1234\t5678', '1234\u00005678']) {
    const response = await create({ phone });
    expect.soft(response.statusCode).toBe(422);
    expect.soft(response.json()).toMatchObject({
      code: 'VALIDATION_FAILED',
      errors: [{ field: 'phone', code: 'INVALID_FORMAT' }],
    });
  }
});

it('rejects NUL characters in family text fields without persisting a truncated family', async () => {
  const { app, headers, create } = await setup();
  for (const field of ['name', 'address', 'neighborhood'] as const) {
    const response = await create({ [field]: 'Valor\u0000com nulo' });
    expect.soft(response.statusCode).toBe(422);
    expect.soft(response.json()).toMatchObject({
      code: 'VALIDATION_FAILED',
      errors: [{ field, code: 'INVALID_FORMAT' }],
    });
  }
  const listed = await app.inject({ method: 'GET', url: '/api/v1/families', headers });
  expect(listed.json()).toMatchObject({ items: [], totalItems: 0 });
});

it('preserves full family access when a coordinator also records attendance', async () => {
  const { app, headers, create } = await setup(['PERIODIC_ACTIVITY', 'COORDINATOR']);
  const response = await create({ name: 'Família Exemplo', phone: '+55 92 99999-1234' });
  expect(response.statusCode).toBe(201);
  const family = response.json<FamilyResponse>();
  expect(family.phone).toBe('+55 92 99999-1234');

  const detail = await app.inject({ method: 'GET', url: `/api/v1/families/number/${family.number}`, headers });
  expect(detail.statusCode).toBe(200);
  expect(detail.json()).toEqual(family);
});

it('rejects null characters in stored text and search filters before writing any records', async () => {
  const { app, headers, create } = await setup(['COORDINATOR']);
  const family = await create({ name: 'Test\0Family' });
  const project = await app.inject({
    method: 'POST', url: '/api/v1/projects', headers: { ...headers, 'idempotency-key': randomUUID() },
    payload: { name: 'Test\0Project', startDate: '2026-10-01' },
  });
  for (const response of [family, project]) {
    expect.soft(response.statusCode).toBe(422);
    expect.soft(response.json().errors).toEqual([expect.objectContaining({ field: 'name', code: 'INVALID_FORMAT' })]);
  }
  for (const collection of ['families', 'projects']) {
    const url = '/api/v1/' + collection;
    const query = await app.inject({ url: url + '?search=Test%00', headers });
    expect.soft(query.statusCode).toBe(400);
    expect.soft((await app.inject({ url, headers })).json().totalItems).toBe(0);
  }
});
