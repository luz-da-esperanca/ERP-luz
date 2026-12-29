import { createApp } from '../../../src/server/app.ts';
import { createPrismaPersistence } from '../../../src/server/persistence.ts';
import { loginTo, provisionRegistrar } from './registration-fixtures.ts';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it, onTestFinished } from 'vitest';
import { createDatabase } from '../../../src/server/database.ts';
import { createIsolatedDatabase } from '../../helpers/isolated-database.ts';

let isolated: Awaited<ReturnType<typeof createIsolatedDatabase>>;
beforeAll(async () => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error('An isolated test database is required.');
  isolated = await createIsolatedDatabase(url);
}, 30_000);
afterAll(async () => { await isolated?.close(); });

it('enforces canonical CPF uniqueness and non-overlapping half-open periods per person and family', async () => {
  const db = createDatabase(isolated.connectionString);
  onTestFinished(() => db.close());
  const personId = randomUUID();
  const family = await db.client.family.create({ data: { id: randomUUID(), createdAt: new Date() } });
  const insert = (cpf: string, id = randomUUID()) => db.client.$executeRaw`
    INSERT INTO persons (id, name, cpf, created_at) VALUES (${id}::uuid, 'Ana', ${cpf}, now())`;
  await expect(insert('01234567890', personId)).resolves.toBe(1);
  await expect(insert('01234567890')).rejects.toThrow();
  await expect(insert('012.345.678-90')).rejects.toThrow();
  const link = (start: string, end: string | null) => db.client.$executeRaw`
    INSERT INTO family_links (id, person_id, family_id, start_date, end_date)
    VALUES (${randomUUID()}::uuid, ${personId}::uuid, ${family.id}::uuid, ${start}::date, ${end}::date)`;
  await expect(link('2025-01-01', '2025-02-01')).resolves.toBe(1);
  await expect(link('2025-02-01', null)).resolves.toBe(1);
  await expect(link('2025-01-31', null)).rejects.toThrow();
  await expect(link('2024-01-01', '2024-01-01')).rejects.toThrow();
});

async function setupApi() {
  const db = createDatabase(isolated.connectionString);
  const actor = await provisionRegistrar(db);
  const family = await db.client.family.create({ data: { id: randomUUID(), createdAt: new Date() } });
  const app = createApp({ checkDatabase: db.check, persistence: createPrismaPersistence(db.client) });
  onTestFinished(async () => {
    await app.close();
    await db.close();
  });
  const headers = await loginTo(app, actor);
  const post = (cpf: string, key = randomUUID()) => app.inject({
    method: 'POST', url: '/api/v1/persons', headers: { ...headers, 'idempotency-key': key },
    payload: { name: 'Ana', cpf, familyId: family.id, linkStartDate: '2025-03-01' },
  });
  return { db, actor, family, app, headers, post };
}

it('serializes retries and prevents concurrent duplicates without disclosing CPF in responses or history', async () => {
  const { db, actor, family, post } = await setupApi();
  const cpf = '52998224725';
  const results = await Promise.all([post(cpf), post('529.982.247-25')]);
  expect(results.map((result) => result.statusCode).sort()).toEqual([201, 409]);
  // This operation ID deliberately shares a prefix with a synthetic CPF.
  const key = '52998200-1111-4000-8000-000000000000';
  const [first, retry] = await Promise.all([post('11144477735', key), post('111.444.777-35', key)]);
  expect(first.statusCode).toBe(201);
  expect(retry.statusCode).toBe(201);
  expect(retry.json()).toEqual(first.json());
  const conflict = await post(cpf, key);
  expect(conflict.statusCode).toBe(409);
  expect(conflict.json()).toMatchObject({ code: 'IDEMPOTENCY_CONFLICT' });
  expect(await db.client.familyLink.count({ where: { familyId: family.id } })).toBe(2);
  const entries = await db.client.auditEntryRecord.findMany({ where: { actorId: actor.id, entityType: { in: ['PERSON', 'FAMILY_LINK'] } } });
  expect(entries).toHaveLength(4);
  const confirmations = await db.client.operationConfirmation.findMany({ where: { actorId: actor.id, operationType: 'CREATE_PERSON' } });
  expect(confirmations).toHaveLength(2);
  for (const entry of entries) {
    expect(entry.factDate).toBe('2025-03-01');
    expect(confirmations.map((item) => item.operationId)).toContain(entry.operationId);
  }
  const snapshots = [
    ...entries.flatMap((entry) => [entry.beforeJson, entry.afterJson]),
    ...confirmations.map((confirmation) => confirmation.responseBody),
    ...[...results, first, retry, conflict].map((response) => response.json<unknown>()),
  ];
  for (const snapshot of snapshots) {
    const json = JSON.stringify(snapshot);
    expect(json).not.toMatch(/"cpf":/i);
    for (const value of [cpf, '529.982.247-25', '11144477735', '111.444.777-35']) {
      expect(json).not.toContain(JSON.stringify(value));
    }
  }
});

it('recovers the person and link from PostgreSQL without exposing CPF or inferring missing fields', async () => {
  const { post, family, app, headers } = await setupApi();
  const created = await post('12345678909');
  expect(created.statusCode).toBe(201);
  const { id, name, familyLink } = created.json<{ id: string; name: string; familyLink: unknown }>();
  const summary = { id, name, familyLinks: [familyLink] };
  const list = await app.inject({ method: 'GET', url: '/api/v1/persons?search=ANA&familyId=' + family.id, headers });
  expect(list.json()).toMatchObject({ items: [summary], totalItems: 1 });
  const detail = await app.inject({ method: 'GET', url: '/api/v1/persons/' + id, headers });
  expect(detail.json()).toEqual({
    ...summary, birthDate: null, birthDateUnknown: true, occupation: null, phone: null,
    documentId: null, educationLevel: null, sex: null,
  });
});

it('rolls back the person, link, first audit and confirmation if the second audit fails', async () => {
  const { db, actor, family, post } = await setupApi();
  await db.client.$executeRaw`ALTER TABLE audit_entries ADD CONSTRAINT simulate_failure CHECK (entity_type <> 'FAMILY_LINK') NOT VALID`;
  try {
    const response = await post('39053344705');
    expect(response.statusCode).toBe(500);
    expect(response.body).not.toContain('39053344705');
    expect(await db.client.person.count({ where: { cpf: '39053344705' } })).toBe(0);
    expect(await db.client.familyLink.count({ where: { familyId: family.id } })).toBe(0);
    expect(await db.client.auditEntryRecord.count({ where: { actorId: actor.id, entityType: 'PERSON' } })).toBe(0);
    expect(await db.client.operationConfirmation.count({ where: { actorId: actor.id } })).toBe(0);
  } finally {
    await db.client.$executeRaw`ALTER TABLE audit_entries DROP CONSTRAINT simulate_failure`;
  }
});
