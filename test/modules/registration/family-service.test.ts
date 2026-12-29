import { describe, expect, it } from 'vitest';
import { RegistrationService } from '../../../src/modules/registration/application/registration-service.ts';
import type { RegistrationRepositoryPort } from '../../../src/modules/registration/application/registration-service.ts';
import { InMemoryRegistrationRepository } from '../../../src/modules/registration/infrastructure/in-memory-registration-repository.ts';
import type { AuditTrailPort } from '../../../src/modules/shared/audit-and-idempotency.ts';
import { InMemoryAuditTrail, InMemoryIdempotencyStore } from '../../../src/modules/shared/infrastructure/in-memory-audit-and-idempotency.ts';
import type { MutationContext, TransactionRunner } from '../../../src/modules/shared/transactions.ts';

const FIXED_NOW = new Date('2026-10-26T12:00:00.000Z');
const fixedClock = () => FIXED_NOW;
const ACTOR_ID = '01963000-0000-7000-8000-000000000301';
const OPERATION_ID = '01963000-0000-7000-8000-000000000902';

type RollbackParticipant = { checkpoint: () => () => void };

interface TestContext {
  readonly service: RegistrationService;
  readonly repository: InMemoryRegistrationRepository;
  readonly auditTrail: AuditTrailPort;
}

function setup(): TestContext {
  const repository = new InMemoryRegistrationRepository();
  const auditTrail = new InMemoryAuditTrail(fixedClock);
  const idempotency = new InMemoryIdempotencyStore();
  const participants: readonly RollbackParticipant[] = [repository, auditTrail, idempotency];

  const transactions: TransactionRunner<MutationContext<RegistrationRepositoryPort>> = async (work) => {
    const rollback = participants.map((participant) => participant.checkpoint());
    try {
      return await work({ repository, auditTrail, idempotency });
    } catch (error) {
      for (const restore of rollback.reverse()) restore();
      throw error;
    }
  };

  return { service: new RegistrationService({ repository, transactions, clock: fixedClock }), repository, auditTrail };
}

describe('Registration service (TF-01-02 / PB-03 / RF-CAD-01)', () => {
  it('creates a family with a server-assigned stable number and records its authorship', async () => {
    const { service, auditTrail } = setup();

    const created = await service.createFamily({
      actorId: ACTOR_ID,
      operationId: OPERATION_ID,
      name: 'Família dos Santos',
      address: 'Rua das Flores, 120',
      neighborhood: 'Jardim Esperança',
      postalCode: '69000-000',
      locationType: 'URBAN',
      phone: '(92) 98888-7777',
    });

    expect(created.statusCode).toBe(201);
    expect(created.body).toMatchObject({
      number: 'FAM-000001',
      name: 'Família dos Santos',
      address: 'Rua das Flores, 120',
      neighborhood: 'Jardim Esperança',
      postalCode: '69000-000',
      locationType: 'URBAN',
      phone: '(92) 98888-7777',
    });
    expect(await auditTrail.listByEntity('FAMILY', created.body.id)).toMatchObject([
      { actorId: ACTOR_ID, action: 'CREATE', after: created.body },
    ]);
  });

  it('keeps unregistered family contact data explicitly absent instead of inventing a value', async () => {
    const { service } = setup();

    const created = await service.createFamily({ actorId: ACTOR_ID, operationId: OPERATION_ID });

    expect(created.body).toMatchObject({
      number: 'FAM-000001',
      name: null,
      address: null,
      neighborhood: null,
      postalCode: null,
      locationType: null,
      phone: null,
    });
  });

  it('retrieves a family by its stable number and searches families by name', async () => {
    const { service } = setup();
    await service.createFamily({ actorId: ACTOR_ID, operationId: OPERATION_ID, name: 'Família dos Santos' });
    await service.createFamily({ actorId: ACTOR_ID, operationId: `${OPERATION_ID.slice(0, -1)}3`, name: 'Família Oliveira' });

    const byNumber = await service.getFamilyByNumber('FAM-000001');
    expect(byNumber).toMatchObject({ number: 'FAM-000001', name: 'Família dos Santos' });

    const page = await service.listFamilies({ search: 'oliveira' }, { page: 1, pageSize: 20 });
    expect(page.totalItems).toBe(1);
    expect(page.items).toMatchObject([{ number: 'FAM-000002', name: 'Família Oliveira' }]);

    const byExactNumber = await service.listFamilies({ number: 'FAM-000001' }, { page: 1, pageSize: 20 });
    expect(byExactNumber.totalItems).toBe(1);
    expect(byExactNumber.items).toMatchObject([{ number: 'FAM-000001' }]);
  });

  it('reports an unknown family number as not found', async () => {
    const { service } = setup();
    await expect(service.getFamilyByNumber('FAM-999999')).rejects.toMatchObject({
      status: 404,
      code: 'RESOURCE_NOT_FOUND',
    });
  });
});
