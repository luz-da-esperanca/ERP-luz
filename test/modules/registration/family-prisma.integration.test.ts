import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it, onTestFinished } from 'vitest';
import { hashPassword } from '../../../src/modules/access/infrastructure/password-hasher.ts';
import { RegistrationService } from '../../../src/modules/registration/application/registration-service.ts';
import { createApp } from '../../../src/server/app.ts';
import { createDatabase } from '../../../src/server/database.ts';
import { createPrismaPersistence } from '../../../src/server/persistence.ts';
import { createIsolatedDatabase } from '../../helpers/isolated-database.ts';

const controlUrl = process.env.TEST_DATABASE_URL;
if (!controlUrl) {
  throw new Error('Set TEST_DATABASE_URL to an isolated PostgreSQL database before running integration tests.');
}
let connectionString: string;
let closeIsolatedDatabase: (() => Promise<void>) | undefined;
beforeAll(async () => {
  const isolated = await createIsolatedDatabase(controlUrl);
  connectionString = isolated.connectionString;
  closeIsolatedDatabase = isolated.close;
}, 30_000);
afterAll(async () => { await closeIsolatedDatabase?.(); });

const PASSWORD = 'SyntheticFamilyPassword!123';
type TestDatabase = ReturnType<typeof createDatabase>;

async function provisionRegistrar(database: TestDatabase, profile = 'SOCIAL_ASSISTANCE'): Promise<{ id: string; login: string }> {
  const id = randomUUID();
  const login = `family-${randomUUID()}`;
  const now = new Date();
  await database.client.user.create({
    data: {
      id,
      login,
      displayName: 'Synthetic Family Registrar',
      passwordHash: hashPassword(PASSWORD),
      status: 'ACTIVE',
      version: 1,
      createdAt: now,
      updatedAt: now,
      profiles: { create: { profile, assignedAt: now } },
    },
  });
  return { id, login };
}

async function cleanup(database: TestDatabase, actorIds: readonly string[]): Promise<void> {
  const ids = [...actorIds];
  await database.client.$executeRawUnsafe('TRUNCATE families RESTART IDENTITY');
  await database.client.auditEntryRecord.deleteMany({ where: { actorId: { in: ids } } });
  await database.client.operationConfirmation.deleteMany({ where: { actorId: { in: ids } } });
  await database.client.loginAttemptState.deleteMany({ where: { login: { startsWith: 'family-' } } });
  await database.client.user.deleteMany({ where: { id: { in: ids } } });
}

async function loginTo(app: Awaited<ReturnType<typeof createApp>>, actor: { login: string }) {
  const response = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { loginIdentifier: actor.login, password: PASSWORD },
  });
  expect(response.statusCode).toBe(200);
  return { authorization: `Bearer ${response.json<{ sessionToken: string }>().sessionToken}` };
}

async function setupFamilyApi(profile = 'SOCIAL_ASSISTANCE') {
  const database = createDatabase(connectionString);
  const actor = await provisionRegistrar(database, profile);
  const app = createApp({ checkDatabase: database.check, persistence: createPrismaPersistence(database.client) });
  onTestFinished(async () => {
    await app.close();
    await cleanup(database, [actor.id]);
    await database.close();
  });

  return { database, actor, app };
}

it('assigns stable sequential family numbers, stores absent contact data as NULL and records authorship', async () => {
  const { database, actor, app } = await setupFamilyApi();
  const headers = await loginTo(app, actor);
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/families',
    headers: { ...headers, 'idempotency-key': randomUUID() },
    payload: { name: 'Família dos Santos', postalCode: '69000000', locationType: 'URBAN' },
  });
  expect(created.statusCode).toBe(201);
  const family = created.json<{ id: string; number: string }>();
  expect(family.number).toBe('FAM-000001');

  const row = await database.client.family.findUniqueOrThrow({ where: { id: family.id } });
  expect(row).toMatchObject({
    number: 'FAM-000001',
    name: 'Família dos Santos',
    postalCode: '69000-000',
    locationType: 'URBAN',
    address: null,
    neighborhood: null,
    phone: null,
  });

  const second = await app.inject({
    method: 'POST',
    url: '/api/v1/families',
    headers: { ...headers, 'idempotency-key': randomUUID() },
    payload: {},
  });
  expect(second.statusCode).toBe(201);
  expect(second.json<{ number: string }>()).toMatchObject({ number: 'FAM-000002' });

  const audits = await database.client.auditEntryRecord.findMany({ where: { entityType: 'FAMILY', entityId: family.id } });
  expect(audits).toHaveLength(1);
  expect(audits[0]).toMatchObject({ actorId: actor.id, action: 'CREATE', beforeJson: null });
  expect(audits[0]?.afterJson).toMatchObject({ id: family.id, number: 'FAM-000001' });

  expect(await database.client.operationConfirmation.count({
    where: { operationType: 'CREATE_FAMILY', actorId: actor.id },
  })).toBe(2);

  const byNumber = await app.inject({ method: 'GET', url: '/api/v1/families/number/fam-000001', headers });
  expect(byNumber.statusCode).toBe(200);
  expect(byNumber.json()).toMatchObject({ id: family.id, number: 'FAM-000001' });
});

it('keeps the family number unique and immutable at the database level', async () => {
  const database = createDatabase(connectionString);
  onTestFinished(async () => {
    await database.client.$executeRawUnsafe('TRUNCATE families RESTART IDENTITY');
    await database.close();
  });

  const created = await database.client.family.create({
    data: { id: randomUUID(), name: 'Família Imutável', createdAt: new Date() },
  });
  expect(created.number).toBe('FAM-000001');

  await expect(database.client.family.create({
    data: { id: randomUUID(), createdAt: new Date() },
  })).resolves.toMatchObject({ number: 'FAM-000002' });

  await expect(
    database.client.$executeRaw`UPDATE families SET number = 'FAM-000099' WHERE id = ${created.id}::uuid`,
  ).rejects.toThrow();

  await expect(
    database.client.$executeRaw`INSERT INTO families (id, number, created_at)
      VALUES (${randomUUID()}::uuid, 'FAM-000001', now())`,
  ).rejects.toThrow();

  await expect(
    database.client.$executeRaw`INSERT INTO families (id, number, created_at)
      VALUES (${randomUUID()}::uuid, 'FAM-000003', now())`,
  ).resolves.toBe(1);

  await expect(
    database.client.$executeRaw`INSERT INTO families (id, number, created_at)
      VALUES (${randomUUID()}::uuid, 'FAM-ABCDE', now())`,
  ).rejects.toThrow();
});

it('replays an identical request and rejects a divergent payload for the same key without duplicating families', async () => {
  const { database, actor, app } = await setupFamilyApi();
  const headers = await loginTo(app, actor);
  const operationId = randomUUID();
  const payload = { name: 'Família Repetida' };

  const first = await app.inject({ method: 'POST', url: '/api/v1/families', headers: { ...headers, 'idempotency-key': operationId }, payload });
  const replay = await app.inject({ method: 'POST', url: '/api/v1/families', headers: { ...headers, 'idempotency-key': operationId }, payload });
  expect(first.statusCode).toBe(201);
  expect(replay.json()).toEqual(first.json());

  const conflict = await app.inject({
    method: 'POST',
    url: '/api/v1/families',
    headers: { ...headers, 'idempotency-key': operationId },
    payload: { name: 'Outra Família' },
  });
  expect(conflict.statusCode).toBe(409);

  expect(await database.client.family.count({ where: { name: { contains: 'Família' } } })).toBe(1);
  expect(await database.client.auditEntryRecord.count({ where: { entityType: 'FAMILY', actorId: actor.id } })).toBe(1);
});

it('returns one family per distinct operation while the sequence never reuses a number', async () => {
  const database = createDatabase(connectionString);
  const actor = await provisionRegistrar(database);
  const persistence = createPrismaPersistence(database.client);
  onTestFinished(async () => {
    await cleanup(database, [actor.id]);
    await database.close();
  });

  const service = new RegistrationService({
    repository: persistence.registrationRepository,
    transactions: persistence.registrationTransactions,
  });

  const outcomes = await Promise.allSettled(Array.from({ length: 8 }, (_, index) => service.createFamily({
    actorId: actor.id,
    operationId: randomUUID(),
    name: `Família Concorrente ${index}`,
  })));

  expect(outcomes.every((outcome) => outcome.status === 'fulfilled')).toBe(true);
  const numbers = outcomes.flatMap((outcome) => outcome.status === 'fulfilled' ? [outcome.value.body.number] : []);
  expect(new Set(numbers).size).toBe(8);
  expect(await database.client.family.count()).toBe(8);
  expect(await database.client.auditEntryRecord.count({ where: { entityType: 'FAMILY', actorId: actor.id } })).toBe(8);
});

it('rolls back the family row, its audit and its confirmation when the audit write fails', async () => {
  const database = createDatabase(connectionString);
  const actor = await provisionRegistrar(database);
  const persistence = createPrismaPersistence(database.client);
  onTestFinished(async () => {
    await cleanup(database, [actor.id]);
    await database.close();
  });

  const service = new RegistrationService({
    repository: persistence.registrationRepository,
    transactions: (work) => createPrismaPersistence(database.client).registrationTransactions((context) => work({
      ...context,
      auditTrail: {
        record: async () => { throw new Error('Simulated audit write failure.'); },
        listByEntity: async () => [],
      },
    })),
  });

  await expect(service.createFamily({
    actorId: actor.id,
    operationId: randomUUID(),
    name: 'Família com Falha',
  })).rejects.toThrow('Simulated audit write failure.');

  expect(await database.client.family.count({ where: { name: 'Família com Falha' } })).toBe(0);
  expect(await database.client.auditEntryRecord.count({ where: { entityType: 'FAMILY', actorId: actor.id } })).toBe(0);
  expect(await database.client.operationConfirmation.count({ where: { actorId: actor.id } })).toBe(0);
});

it('authorizes family reads and writes on the server regardless of the requested route', async () => {
  const database = createDatabase(connectionString);
  const deniedActor = await provisionRegistrar(database, 'BAZAR');
  const readerActor = await provisionRegistrar(database, 'PERIODIC_ACTIVITY');
  const app = createApp({ checkDatabase: database.check, persistence: createPrismaPersistence(database.client) });
  onTestFinished(async () => {
    await app.close();
    await cleanup(database, [deniedActor.id, readerActor.id]);
    await database.close();
  });

  const deniedHeaders = await loginTo(app, deniedActor);
  const deniedWrite = await app.inject({
    method: 'POST',
    url: '/api/v1/families',
    headers: { ...deniedHeaders, 'idempotency-key': randomUUID() },
    payload: { name: 'Família Negada' },
  });
  expect(deniedWrite.statusCode).toBe(403);
  expect((await app.inject({ method: 'GET', url: '/api/v1/families', headers: deniedHeaders })).statusCode).toBe(403);

  const readerHeaders = await loginTo(app, readerActor);
  expect((await app.inject({ method: 'GET', url: '/api/v1/families', headers: readerHeaders })).statusCode).toBe(200);
  expect((await app.inject({
    method: 'POST',
    url: '/api/v1/families',
    headers: { ...readerHeaders, 'idempotency-key': randomUUID() },
    payload: { name: 'Família do Leitor' },
  })).statusCode).toBe(403);

  expect(await database.client.family.count()).toBe(0);
});

it.each(['PERIODIC_ACTIVITY', 'POINT_IN_TIME_SERVICE', 'STOCK_DISTRIBUTION'])(
  'returns only family identity on all three reads for %s',
  async (profile) => {
    const { database, actor, app } = await setupFamilyApi(profile);

    const { id, number, name } = await database.client.family.create({
      data: {
        id: randomUUID(), name: 'Família Exemplo', createdAt: new Date(),
        address: 'Rua Exemplo, 123', neighborhood: 'Centro', postalCode: '69000-000',
        locationType: 'URBAN', phone: '99999-1234',
      },
    });
    const headers = await loginTo(app, actor);
    const identity = { id, number, name };
    const list = await app.inject({ method: 'GET', url: '/api/v1/families?search=Exemplo', headers });
    expect(list.statusCode).toBe(200);
    expect(list.json<{ items: unknown[] }>().items).toEqual([identity]);

    for (const path of [id, `number/${number}`]) {
      const detail = await app.inject({ method: 'GET', url: `/api/v1/families/${path}`, headers });
      expect(detail.statusCode).toBe(200);
      expect(detail.json()).toEqual(identity);
    }
  },
);

it('matches literal PostgreSQL pattern characters in family names and totals', async () => {
  const database = createDatabase(connectionString);
  onTestFinished(async () => {
    await cleanup(database, []);
    await database.close();
  });
  const names = ['Grupo 10%', 'Grupo A_B', 'Grupo A\\B', 'Grupo AXB'];
  await database.client.family.createMany({
    data: names.map((name) => ({ id: randomUUID(), name, createdAt: new Date() })),
  });
  const persistence = createPrismaPersistence(database.client);
  const service = new RegistrationService({
    repository: persistence.registrationRepository,
    transactions: persistence.registrationTransactions,
  });

  for (const [search, expected] of [['%', 'Grupo 10%'], ['a_b', 'Grupo A_B'], ['\\', 'Grupo A\\B']] as const) {
    const page = await service.listFamilies({ search });
    expect(page.items.map((family) => family.name)).toEqual([expected]);
    expect(page.totalItems).toBe(1);
  }
});

it('confirms concurrent HTTP retries with the same key exactly once', async () => {
  const { database, actor, app } = await setupFamilyApi();
  const operationId = randomUUID();
  const headers = { ...await loginTo(app, actor), 'idempotency-key': operationId };
  const responses = await Promise.all(['Família Teste', '  Família Teste  '].map((name) =>
    app.inject({ method: 'POST', url: '/api/v1/families', headers, payload: { name } })));

  const family = await database.client.family.findFirstOrThrow();
  expect(await database.client.family.count()).toBe(1);
  for (const response of responses) {
    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({ ...family, createdAt: family.createdAt.toISOString() });
  }
  expect(await database.client.auditEntryRecord.count({
    where: { actorId: actor.id, entityType: 'FAMILY', operationId },
  })).toBe(1);
  expect(await database.client.operationConfirmation.count({
    where: { actorId: actor.id, operationType: 'CREATE_FAMILY', operationId },
  })).toBe(1);
});
