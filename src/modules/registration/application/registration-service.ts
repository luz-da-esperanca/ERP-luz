import type { NewPerson, FamilyLink, PersonFields } from '../domain/person.ts';
import type { MutationContext, TransactionRunner } from '../../shared/transactions.ts';
import type { Page, Pagination } from '../../shared/pagination.ts';
import { buildPage, DEFAULT_PAGINATION } from '../../shared/pagination.ts';
import { generateUuidV7, isUuidV4OrV7 } from '../../shared/identifiers-and-time.ts';
import { resourceNotFoundError } from '../../shared/errors.ts';
import {
  validateCreateFamilyFields,
  type FamilyRecord,
  type FamilyView,
} from '../domain/family-types.ts';

export interface PersonSummary {
  readonly id: string;
  readonly name: string;
  readonly familyLinks: readonly FamilyLink[];
}

export interface PersonDetail extends PersonSummary, PersonFields {}

export interface PersonFilter {
  readonly search?: string;
  readonly familyId?: string;
}

export type NewFamily = Omit<FamilyRecord, 'number'>;

export interface FamilyFilter {
  readonly number?: string;
  readonly search?: string;
}

export interface RegistrationRepositoryPort {
  findPerson(id: string): Promise<PersonDetail | null>;
  listPersons(filter: PersonFilter, pagination: Pagination): Promise<{ items: PersonSummary[]; total: number }>;
  createPerson(person: NewPerson): Promise<void>;
  createFamily(record: NewFamily): Promise<FamilyRecord>;
  findFamilyById(id: string): Promise<FamilyRecord | null>;
  findFamilyByNumber(number: string): Promise<FamilyRecord | null>;
  listFamilies(filter?: FamilyFilter, pagination?: Pagination): Promise<readonly FamilyRecord[]>;
  countFamilies(filter?: FamilyFilter): Promise<number>;
}

export interface RegistrationServiceDependencies {
  readonly repository: RegistrationRepositoryPort;
  readonly transactions: TransactionRunner<MutationContext<RegistrationRepositoryPort>>;
  readonly clock?: () => Date;
}

export class RegistrationService {
  private readonly repository: RegistrationRepositoryPort;
  private readonly transactions: TransactionRunner<MutationContext<RegistrationRepositoryPort>>;
  private readonly clock: () => Date;

  constructor(deps: RegistrationServiceDependencies) {
    this.repository = deps.repository;
    this.transactions = deps.transactions;
    this.clock = deps.clock ?? (() => new Date());
  }

  async listFamilies(
    filter?: FamilyFilter,
    pagination: Pagination = DEFAULT_PAGINATION,
  ): Promise<Page<FamilyView>> {
    const normalized = normalizeFamilyFilter(filter);
    const [records, totalItems] = await Promise.all([
      this.repository.listFamilies(normalized, pagination),
      this.repository.countFamilies(normalized),
    ]);
    return buildPage(records, totalItems, pagination);
  }

  async getFamilyById(id: string): Promise<FamilyView> {
    if (!isUuidV4OrV7(id)) {
      throw resourceNotFoundError('Família não encontrada.');
    }
    const record = await this.repository.findFamilyById(id);
    if (!record) {
      throw resourceNotFoundError('Família não encontrada.');
    }
    return record;
  }

  async getFamilyByNumber(number: string): Promise<FamilyView> {
    const normalized = typeof number === 'string' ? number.trim().toUpperCase() : '';
    const record = await this.repository.findFamilyByNumber(normalized);
    if (!record) {
      throw resourceNotFoundError('Família não encontrada.');
    }
    return record;
  }

  async createFamily(input: {
    readonly actorId: string;
    readonly operationId: string;
    readonly name?: unknown;
    readonly address?: unknown;
    readonly neighborhood?: unknown;
    readonly postalCode?: unknown;
    readonly locationType?: unknown;
    readonly phone?: unknown;
  }): Promise<{ readonly statusCode: number; readonly body: FamilyView }> {
    const fields = validateCreateFamilyFields(input);

    const result = await this.transactions(({ repository, auditTrail, idempotency }) => idempotency.execute({
      operationType: 'CREATE_FAMILY',
      actorId: input.actorId,
      operationId: input.operationId,
      payload: { ...fields },
      run: async () => {
        const now = this.clock();
        const saved = await repository.createFamily({
          id: generateUuidV7(now.getTime()),
          ...fields,
          createdAt: now.toISOString(),
        });

        await auditTrail.record({
          actorId: input.actorId,
          entityType: 'FAMILY',
          entityId: saved.id,
          action: 'CREATE',
          before: null,
          after: { ...saved },
          operationId: input.operationId,
        });

        return { statusCode: 201, body: saved };
      },
    }));

    return { statusCode: result.statusCode, body: result.body };
  }
}

export function normalizeFamilyFilter(filter?: FamilyFilter): FamilyFilter | undefined {
  const number = typeof filter?.number === 'string' ? filter.number.trim().toUpperCase() : '';
  const search = typeof filter?.search === 'string' ? filter.search.trim() : '';
  if (number.length === 0 && search.length === 0) return undefined;
  return {
    ...(number.length > 0 ? { number } : {}),
    ...(search.length > 0 ? { search } : {}),
  };
}
