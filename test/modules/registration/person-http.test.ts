import { randomUUID } from 'node:crypto';
import { expect, it, onTestFinished } from 'vitest';
import { createApp } from '../../../src/server/app.ts';
import type { AccessProfile } from '../../../src/modules/access/domain/access-types.ts';

const registration = { name: ' Ana ', cpf: '012.345.678-90', linkStartDate: '2026-10-10' };

async function setup(profile: AccessProfile = 'SOCIAL_ASSISTANCE') {
  const credentials = { loginIdentifier: 'synthetic-registrar', password: 'SyntheticPassword!123' };
  const app = createApp({
    checkDatabase: async () => {},
    clock: () => new Date('2026-10-11T01:00:00Z'),
    seedUsers: [{
      id: randomUUID(), displayName: 'Synthetic Registrar', profiles: [profile], ...credentials,
    }],
  });
  onTestFinished(() => app.close());
  const login = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: credentials });
  expect(login.statusCode).toBe(200);
  const headers = { authorization: 'Bearer ' + login.json<{ sessionToken: string }>().sessionToken };
  const post = (payload: Record<string, unknown>, key = randomUUID()) => app.inject({
    method: 'POST', url: '/api/v1/persons', headers: { ...headers, 'idempotency-key': key }, payload,
  });
  const get = (suffix = '') => app.inject({ method: 'GET', url: '/api/v1/persons' + suffix, headers });
  const family = await app.inject({
    method: 'POST', url: '/api/v1/families', headers: { ...headers, 'idempotency-key': randomUUID() }, payload: {},
  });
  return { app, headers, post, get, familyId: family.json<{ id?: string }>().id };
}

it('validates the minimum fields, CPF and civil dates before accepting a registration', async () => {
  const { post, familyId } = await setup();
  expect(familyId).toBeDefined();
  const invalid: Record<string, unknown[]> = {
    cpf: [undefined, null, 1234567890, '', '  ', '0123456789', '01234567891', '11111111111',
      '012.345678-90', 'x01234567890', '01234567890x', '012345678900', '01234567800'],
    familyId: [undefined, null, 'unknown'],
    name: [undefined, 1, '   ', 'x'.repeat(151)],
    linkStartDate: [undefined, '2026-02-30', '2026-10-11'],
    birthDate: ['2026-10-11', '2026-02-29', 0],
    phone: ['--------'], kinship: [true], educationLevel: [123],
  };
  for (const [field, values] of Object.entries(invalid)) {
    for (const value of values) {
      const response = await post({ ...registration, familyId, [field]: value });
      expect(response.statusCode, field).toBe(422);
      expect(response.json()).toMatchObject({ code: 'VALIDATION_FAILED', errors: [{ field }] });
    }
  }
  const lateBirth = await post({ ...registration, familyId, linkStartDate: '2025-01-01', birthDate: '2025-01-02' });
  expect(lateBirth.statusCode).toBe(422);
  for (const field of ['titular', 'religion', 'health', 'actorId']) {
    expect((await post({ ...registration, familyId, [field]: true })).statusCode).toBe(400);
  }
});

it.each(['ADMIN', 'POINT_IN_TIME_SERVICE', 'COORDINATOR'] as const)(
  'denies standalone registration and consultation for %s',
  async (profile) => {
    const { app, post, get } = await setup(profile);
    expect((await app.inject({ method: 'POST', url: '/api/v1/persons', payload: {} })).statusCode).toBe(401);
    expect((await post(registration)).statusCode).toBe(403);
    expect((await get()).statusCode).toBe(403);
    expect((await get('/' + randomUUID())).statusCode).toBe(403);
  },
);

it('registers homonyms with distinct CPF values and atomically confirms the normalized initial link', async () => {
  const { familyId, post, app, headers } = await setup();
  const payload = { ...registration, familyId };
  expect((await app.inject({ method: 'POST', url: '/api/v1/persons', headers, payload })).statusCode).toBe(400);
  expect((await post({ ...payload, familyId: randomUUID() })).statusCode).toBe(404);
  const key = randomUUID();
  const first = await post(payload, key);
  expect(first.statusCode).toBe(201);
  expect(first.json()).toEqual({
    id: expect.any(String), name: 'Ana', birthDate: null, birthDateUnknown: true,
    familyLink: { id: expect.any(String), familyId, kinship: null, startDate: '2026-10-10', endDate: null },
  });
  const replay = await post({ ...payload, cpf: '01234567890', birthDate: '' }, key);
  expect(replay.json()).toEqual(first.json());
  expect((await post({ ...payload, cpf: '52998224725' }, key)).statusCode).toBe(409);
  const duplicate = await post({ ...payload, cpf: '01234567890' });
  expect(duplicate.statusCode).toBe(409);
  expect(duplicate.json()).toMatchObject({ code: 'DUPLICATE_RESOURCE' });
  expect(duplicate.body).not.toContain('01234567890');
  const second = await post({ ...payload, cpf: '52998224725', birthDate: '2000-02-29', kinship: 'MOTHER' });
  expect(second.statusCode).toBe(201);
  expect(second.json()).toMatchObject({ birthDate: '2000-02-29', birthDateUnknown: false, familyLink: { kinship: 'MOTHER' } });
});

it('reads only authorized fields and filters links without accepting a CPF lookup', async () => {
  const { post, get, familyId, app } = await setup();
  const details = {
    name: 'Ágata', occupation: 'Professora', educationLevel: 'Superior', sex: 'F',
    documentId: 'DOC-TESTE', phone: '99999-9999', birthDate: '2000-02-29',
  };
  const created = await post({ ...registration, ...details, familyId });
  const { id, familyLink } = created.json<{ id: string; familyLink: unknown }>();
  const summary = { id, name: details.name, familyLinks: [familyLink] };
  const detail = await get('/' + id);
  expect(detail.statusCode).toBe(200);
  expect(detail.json()).toEqual({ ...details, ...summary, birthDateUnknown: false });
  expect((await get('?search=gAt&familyId=' + familyId)).json()).toEqual({
    items: [summary], page: 1, pageSize: 20, totalItems: 1, totalPages: 1,
  });
  expect((await get('?familyId=' + randomUUID())).json()).toMatchObject({ items: [], totalItems: 0 });
  expect((await get('?cpf=000')).statusCode).toBe(400);
  expect((await get('?familyId=bad')).statusCode).toBe(400);
  expect((await get('/bad')).statusCode).toBe(404);
  expect((await get('/' + randomUUID())).statusCode).toBe(404);
  expect((await app.inject({ method: 'GET', url: '/api/v1/persons' })).statusCode).toBe(401);
  const restricted = await setup('PERIODIC_ACTIVITY');
  expect((await restricted.get()).statusCode).toBe(403);
  expect((await restricted.get('/' + id)).statusCode).toBe(403);
});

it('rejects NUL characters in person text fields without creating a person or link', async () => {
  const { post, get, familyId } = await setup();
  const fields = ['name', 'kinship', 'sex', 'documentId', 'occupation', 'educationLevel', 'phone'] as const;
  for (const field of fields) {
    const response = await post({ ...registration, familyId, [field]: 'Valor\u0000com nulo' });
    expect.soft(response.statusCode).toBe(422);
    expect.soft(response.json()).toMatchObject({
      code: 'VALIDATION_FAILED',
      errors: [{ field, code: 'INVALID_FORMAT' }],
    });
  }
  const listed = await get();
  expect(listed.json()).toMatchObject({ items: [], totalItems: 0 });
});

it('accepts 150 characters and rejects longer optional registration fields without truncation', async () => {
  const { familyId, post, get } = await setup();
  const fields = ['kinship', 'sex', 'documentId', 'occupation', 'educationLevel'];
  const limit = 'á'.repeat(150);
  const payload = { ...registration, familyId };
  const tooLong = Object.fromEntries(fields.map((field) => [field, limit + 'x']));
  const invalid = await post({ ...payload, ...tooLong });
  expect(invalid.statusCode).toBe(422);
  expect(invalid.json()).toMatchObject({
    errors: expect.arrayContaining(fields.map((field) => expect.objectContaining({ field, code: 'INVALID_LENGTH' }))),
  });
  const valid = await post({ ...payload, ...Object.fromEntries(fields.map((field) => [field, limit])) });
  expect(valid.statusCode).toBe(201);
  const detail = await get('/' + valid.json<{ id: string }>().id);
  expect(detail.json()).toMatchObject({
    sex: limit, documentId: limit, occupation: limit, educationLevel: limit, familyLinks: [{ kinship: limit }],
  });
});
