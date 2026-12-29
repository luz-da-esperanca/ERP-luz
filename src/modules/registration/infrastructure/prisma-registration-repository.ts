import { DEFAULT_PAGINATION, type Pagination } from '../../shared/pagination.ts';
import type { Prisma, Family as FamilyRow } from '../../../server/generated/prisma/client.ts';
import type { FamilyFilter, NewFamily, RegistrationRepositoryPort } from '../application/registration-service.ts';
import { normalizeFamilyFilter } from '../application/registration-service.ts';
import type { FamilyRecord } from '../domain/family-types.ts';

function mapFamilyRow(row: FamilyRow): FamilyRecord {
  return {
    id: row.id,
    number: row.number,
    name: row.name,
    address: row.address,
    neighborhood: row.neighborhood,
    postalCode: row.postalCode,
    locationType: row.locationType,
    phone: row.phone,
    createdAt: row.createdAt.toISOString(),
  };
}

export class PrismaRegistrationRepository implements RegistrationRepositoryPort {
  private readonly client: Prisma.TransactionClient;

  constructor(client: Prisma.TransactionClient) {
    this.client = client;
  }

  async listFamilies(
    filter?: FamilyFilter,
    pagination: Pagination = DEFAULT_PAGINATION,
  ): Promise<readonly FamilyRecord[]> {
    const rows = await this.client.family.findMany({
      where: this.buildFilter(filter),
      skip: (pagination.page - 1) * pagination.pageSize,
      take: pagination.pageSize,
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });
    return rows.map(mapFamilyRow);
  }

  async countFamilies(filter?: FamilyFilter): Promise<number> {
    return this.client.family.count({ where: this.buildFilter(filter) });
  }

  async findFamilyById(id: string): Promise<FamilyRecord | null> {
    const row = await this.client.family.findUnique({ where: { id } });
    return row ? mapFamilyRow(row) : null;
  }

  async findFamilyByNumber(number: string): Promise<FamilyRecord | null> {
    const row = await this.client.family.findUnique({ where: { number } });
    return row ? mapFamilyRow(row) : null;
  }

  async createFamily(record: NewFamily): Promise<FamilyRecord> {
    const created = await this.client.family.create({
      data: {
        id: record.id,
        name: record.name,
        address: record.address,
        neighborhood: record.neighborhood,
        postalCode: record.postalCode,
        locationType: record.locationType,
        phone: record.phone,
        createdAt: new Date(record.createdAt),
      },
    });
    return mapFamilyRow(created);
  }

  private buildFilter(filter?: FamilyFilter): Prisma.FamilyWhereInput {
    const normalized = normalizeFamilyFilter(filter);
    // Prisma translates insensitive contains to ILIKE. Escape both wildcards and the escape character.
    const search = normalized?.search?.replace(/[\\%_]/g, '\\$&');
    return {
      ...(normalized?.number ? { number: normalized.number } : {}),
      ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
    };
  }
}
