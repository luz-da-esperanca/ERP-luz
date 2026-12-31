import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it, onTestFinished } from 'vitest';
import { createIsolatedDatabase } from '../helpers/isolated-database.ts';
import { createApp } from '../../src/server/app.ts';
import { createDatabase } from '../../src/server/database.ts';
import { createPrismaPersistence } from '../../src/server/persistence.ts';
import { hashPassword } from '../../src/modules/access/infrastructure/password-hasher.ts';
import type { StockItemView } from '../../src/modules/social-stock/domain/stock-catalog.ts';
import { Quantity } from '../../src/modules/social-stock/domain/quantity.ts';
import { PrismaAuditTrail } from '../../src/modules/shared/prisma-audit-and-idempotency.ts';
import { StockCatalogService } from '../../src/modules/social-stock/application/stock-catalog-service.ts';

const controlUrl = process.env.TEST_DATABASE_URL;
if (!controlUrl) throw new Error('Set TEST_DATABASE_URL to an isolated PostgreSQL database before running integration tests.');
let connectionString: string;
let closeDatabase: (() => Promise<void>) | undefined;
beforeAll(async () => {
  const isolated = await createIsolatedDatabase(controlUrl);
  connectionString = isolated.connectionString;
  closeDatabase = isolated.close;
}, 30_000);
afterAll(async () => { await closeDatabase?.(); });

async function setup() {
  const database = createDatabase(connectionString);
  const actorId = randomUUID();
  const now = new Date();
  const password = 'SyntheticStockPassword!123';
  await database.client.user.create({ data: { id: actorId, login: actorId, displayName: 'Synthetic Stock Operator',
    passwordHash: hashPassword(password), status: 'ACTIVE', version: 1, createdAt: now, updatedAt: now,
    profiles: { create: { profile: 'STOCK_DISTRIBUTION', assignedAt: now } } } });
  const persistence = createPrismaPersistence(database.client);
  const app = createApp({ checkDatabase: database.check, persistence });
  onTestFinished(async () => { await app.close(); await database.close(); });
  const login = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { loginIdentifier: actorId, password } });
  expect(login.statusCode).toBe(200);
  const headers = { authorization: `Bearer ${login.json<{ sessionToken: string }>().sessionToken}` };
  const create = (resource: string, payload: Record<string, unknown>, key = randomUUID()) => app.inject({
    method: 'POST', url: `/api/v1/${resource}`, headers: { ...headers, 'idempotency-key': key }, payload,
  });
  return { database, persistence, app, actorId, headers, create };
}

it('persists catalogs and item revisions and recovers them through a new application instance', async () => {
  const { database, app, headers, create } = await setup();
  const category = await create('stock-categories', { name: 'Synthetic clothing' });
  expect(category.statusCode).toBe(201);
  const unit = await create('stock-units', { name: 'Synthetic piece', precision: 0 });
  expect(unit.statusCode).toBe(201);
  const size = await create('stock-sizes', { name: 'Synthetic M' });
  expect(size.statusCode).toBe(201);
  const created = await create('stock-items', { name: 'Synthetic shirt', categoryId: category.json<{ id: string }>().id,
    unitId: unit.json<{ id: string }>().id, sizeId: size.json<{ id: string }>().id });
  expect(created.statusCode).toBe(201);
  const original = created.json<StockItemView>();
  const changed = await app.inject({ method: 'PATCH', url: `/api/v1/stock-items/${original.id}`,
    headers: { ...headers, 'idempotency-key': randomUUID() }, payload: { version: 1, sizeId: null, reason: 'Correct the synthetic size.' } });
  expect(changed.statusCode).toBe(200);
  const second = createApp({ checkDatabase: database.check, persistence: createPrismaPersistence(database.client) });
  onTestFinished(() => second.close());
  expect((await second.inject({ method: 'GET', url: `/api/v1/stock-items/${original.id}`, headers })).json()).toEqual(changed.json());
  expect((await second.inject({ method: 'GET', url: `/api/v1/stock-items/${original.id}/revisions/1`, headers })).json()).toEqual(original);
  expect((await second.inject({ method: 'GET', url: `/api/v1/stock-items/${original.id}/revisions/9007199254740991`, headers })).statusCode).toBe(404);
});

it('enforces unit precision and catalog integrity in PostgreSQL, even outside HTTP', async () => {
  const { database } = await setup();
  const now = new Date();
  for (const precision of [-1, 19]) {
    await expect(database.client.stockUnit.create({ data: { id: randomUUID(), name: 'Invalid precision', precision,
      isActive: true, version: 1, createdAt: now, updatedAt: now } })).rejects.toThrow();
  }
  await expect(database.client.stockCategory.create({ data: { id: randomUUID(), name: ' ',
    isActive: true, version: 1, createdAt: now, updatedAt: now } })).rejects.toThrow();
  await expect(database.client.stockSize.create({ data: { id: randomUUID(), name: 'Invalid version',
    isActive: true, version: 0, createdAt: now, updatedAt: now } })).rejects.toThrow();
});

it.each(['audit', 'confirmation'])('rolls back the item, revision, audit and confirmation after a %s failure and permits retry', async (stage) => {
  const { database, persistence, actorId, create } = await setup();
  const categoryId = (await create('stock-categories', { name: 'Rollback category' })).json<{ id: string }>().id;
  const unitId = (await create('stock-units', { name: 'Rollback unit', precision: 0 })).json<{ id: string }>().id;
  const input = { actorId, operationId: randomUUID(), name: `Rollback ${randomUUID()}`, categoryId, unitId };
  const service = new StockCatalogService({ repository: persistence.stockCatalogRepository, clock: () => new Date(),
    transactions: (work) => persistence.stockCatalogTransactions((context) => work({ ...context,
      ...(stage === 'audit' ? { auditTrail: { ...context.auditTrail,
        listByEntity: (entityType: string, entityId: string) => context.auditTrail.listByEntity(entityType, entityId),
        record: (entry) => context.auditTrail.record({ ...entry, after: { session: { token: 'private' } } }) } }
        : { idempotency: { execute: async (request) => {
          await context.idempotency.execute(request);
          throw new Error('Simulated confirmation failure.');
        } } }),
    })),
  });
  await expect(service.createItem(input)).rejects.toThrow(
    stage === 'audit' ? 'Incomplete audit history' : 'Simulated confirmation failure.',
  );
  expect(await database.client.stockItemRevision.count({ where: { name: input.name } })).toBe(0);
  expect(await database.client.stockItem.count({ where: { revisions: { none: {} } } })).toBe(0);
  expect(await database.client.auditEntryRecord.count({ where: { operationId: input.operationId } })).toBe(0);
  expect(await database.client.operationConfirmation.count({ where: { operationId: input.operationId } })).toBe(0);
  const retried = await new StockCatalogService({ repository: persistence.stockCatalogRepository,
    transactions: persistence.stockCatalogTransactions, clock: () => new Date() }).createItem(input);
  expect(retried.statusCode).toBe(201);
  expect(await database.client.stockItemRevision.count({ where: { name: input.name } })).toBe(1);
});

it('commits one item for concurrent retries and rejects concurrent stale revisions without partial history', async () => {
  const { database, app, headers, create } = await setup();
  const categoryId = (await create('stock-categories', { name: 'Concurrent category' })).json<{ id: string }>().id;
  const unitId = (await create('stock-units', { name: 'Concurrent unit', precision: 3 })).json<{ id: string }>().id;
  const operationId = randomUUID();
  const payload = { name: `Concurrent ${randomUUID()}`, categoryId, unitId };
  const responses = await Promise.all(Array.from({ length: 4 }, () => create('stock-items', payload, operationId)));
  expect(responses.map((response) => response.statusCode)).toEqual([201, 201, 201, 201]);
  const original = responses[0]?.json<StockItemView>();
  if (!original) throw new Error('Expected a concurrent item result.');
  for (const response of responses) expect(response.json()).toEqual(original);
  expect(await database.client.auditEntryRecord.count({ where: { operationId } })).toBe(1);
  expect(await database.client.operationConfirmation.count({ where: { operationId } })).toBe(1);
  const conflict = await create('stock-items', { ...payload, name: 'Changed payload' }, operationId);
  expect(conflict.statusCode).toBe(409);
  const edits = await Promise.all(['First edit', 'Second edit'].map((name) => app.inject({
    method: 'PATCH', url: `/api/v1/stock-items/${original.id}`, headers: { ...headers, 'idempotency-key': randomUUID() },
    payload: { name, version: 1, reason: 'Concurrent synthetic correction.' },
  })));
  expect(edits.map((edit) => edit.statusCode).sort()).toEqual([200, 409]);
  expect(await database.client.stockItemRevision.count({ where: { itemId: original.id } })).toBe(2);
  expect(await database.client.auditEntryRecord.count({ where: { entityId: original.id } })).toBe(2);
  expect((await app.inject({ method: 'GET', url: `/api/v1/stock-items/${original.id}/revisions/1`, headers })).json()).toEqual(original);
  await expect(database.client.stockUnit.delete({ where: { id: unitId } })).rejects.toThrow();
});

it('reads all revision codes on a single transaction-bound connection', async () => {
  const { create, persistence } = await setup();
  const category = await create('stock-categories', { name: 'Synthetic fabric' });
  const unit = await create('stock-units', { name: 'Synthetic roll', precision: 0 });
  const size = await create('stock-sizes', { name: 'Synthetic narrow' });
  const created = await create('stock-items', {
    name: 'Synthetic ribbon', categoryId: category.json().id, unitId: unit.json().id, sizeId: size.json().id,
  });
  expect(created.statusCode).toBe(201);
  const item = created.json<StockItemView>();
  const revision = await persistence.stockCatalogTransactions(({ repository }) => repository.findItem(item.id, 1));
  expect(revision).toEqual(item);
});

it('uses the audited unit of each persisted revision without converting historical quantities', async () => {
  const { database, actorId, app, headers, create } = await setup();
  const category = await create('stock-categories', { name: 'Synthetic supplies' });
  const weight = await create('stock-units', { name: 'Synthetic kilogram', precision: 3 });
  const piece = await create('stock-units', { name: 'Synthetic piece', precision: 0 });
  expect([category, weight, piece].map((response) => response.statusCode)).toEqual([201, 201, 201]);
  const pieceId = piece.json<{ id: string }>().id;
  const created = await create('stock-items', {
    name: 'Synthetic supply', categoryId: category.json<{ id: string }>().id, unitId: weight.json<{ id: string }>().id,
  });
  expect(created.statusCode).toBe(201);
  const original = created.json<StockItemView>();
  const url = `/api/v1/stock-items/${original.id}`;
  const operationId = randomUUID();
  const reason = 'Use individual pieces for future records.';
  const edit = () => app.inject({
    method: 'PATCH', url, headers: { ...headers, 'idempotency-key': operationId },
    payload: { version: 1, unitId: pieceId, reason },
  });
  const [first, retry] = await Promise.all([edit(), edit()]);
  expect([first.statusCode, retry.statusCode]).toEqual([200, 200]);
  expect(retry.json()).toEqual(first.json());

  const previous = (await app.inject({ method: 'GET', url: url + '/revisions/1', headers })).json<StockItemView>();
  const current = (await app.inject({ method: 'GET', url, headers })).json<StockItemView>();
  expect(previous).toEqual(original);
  expect(current).toEqual(first.json());
  expect(current.unit).toMatchObject({ id: pieceId, precision: 0 });
  const total = Quantity.parse('0.1', previous.unit).add(Quantity.parse('0.2', previous.unit));
  expect(total.toString()).toBe('0.300');
  expect(() => Quantity.parse('0.1', current.unit)).toThrow(
    expect.objectContaining({ errors: [expect.objectContaining({ code: 'EXCESS_PRECISION' })] }),
  );
  expect(() => total.add(Quantity.parse('1', current.unit))).toThrow(
    expect.objectContaining({ errors: [expect.objectContaining({ code: 'UNIT_MISMATCH' })] }),
  );

  const trail = await new PrismaAuditTrail(database.client).listByEntity('STOCK_ITEM', original.id);
  expect(trail.filter((entry) => entry.operationId === operationId)).toMatchObject([{
    actorId, action: 'UPDATE', reason, before: previous, after: current,
  }]);
});
