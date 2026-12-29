import type { NewPerson } from '../domain/person.ts';
import { DEFAULT_PAGINATION, type Pagination } from '../../shared/pagination.ts';
import type { Prisma, Family as FamilyRow } from '../../../server/generated/prisma/client.ts';
import type { FamilyFilter, NewFamily, PersonFilter, RegistrationRepositoryPort } from '../application/registration-service.ts';
import { normalizeFamilyFilter } from '../application/registration-service.ts';
import type { FamilyRecord } from '../domain/family-types.ts';

// PostgreSQL ILIKE treats percent, underscore and backslash as pattern characters.
function literalSearch(value: string) {
  return { contains: value.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' } as const;
}

const PERSON_SUMMARY = {
  id: true, name: true,
  familyLinks: {
    select: { id: true, familyId: true, kinship: true, startDate: true, endDate: true },
    orderBy: { startDate: 'asc' },
  },
} as const satisfies Prisma.PersonSelect;

function mapLinks(links: Prisma.PersonGetPayload<{ select: typeof PERSON_SUMMARY }>['familyLinks']) {
  return links.map((link) => ({
    ...link, startDate: link.startDate.toISOString().slice(0, 10),
    endDate: link.endDate?.toISOString().slice(0, 10) ?? null,
  }));
}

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

  async findPerson(id: string) {
    const person = await this.client.person.findUnique({
      where: { id },
      select: {
        ...PERSON_SUMMARY, birthDate: true, sex: true, documentId: true,
        occupation: true, educationLevel: true, phone: true,
      },
    });
    if (!person) return null;
    return {
      ...person, birthDate: person.birthDate?.toISOString().slice(0, 10) ?? null,
      familyLinks: mapLinks(person.familyLinks),
    };
  }

  async listPersons(filter: PersonFilter, { page, pageSize }: Pagination) {
    const where: Prisma.PersonWhereInput = {
      ...(filter.search && { name: literalSearch(filter.search) }),
      ...(filter.familyId && { familyLinks: { some: { familyId: filter.familyId } } }),
    };
    const [rows, total] = await Promise.all([
      this.client.person.findMany({
        where, select: PERSON_SUMMARY, orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * pageSize, take: pageSize,
      }),
      this.client.person.count({ where }),
    ]);
    return { items: rows.map((row) => ({ ...row, familyLinks: mapLinks(row.familyLinks) })), total };
  }

  async createPerson(person: NewPerson): Promise<void> {
    const { familyLink, birthDate, ...fields } = person;
    await this.client.person.create({
      data: {
        ...fields,
        birthDate: birthDate ? new Date(birthDate) : null,
        familyLinks: { create: { ...familyLink, startDate: new Date(familyLink.startDate), endDate: null } },
      },
      select: { id: true },
    });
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
    return {
      ...(normalized?.number ? { number: normalized.number } : {}),
      ...(normalized?.search ? { name: literalSearch(normalized.search) } : {}),
    };
  }
}
