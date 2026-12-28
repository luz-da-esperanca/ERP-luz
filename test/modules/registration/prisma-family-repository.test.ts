import { describe, expect, it, vi } from 'vitest';
import { PrismaRegistrationRepository } from '../../../src/modules/registration/infrastructure/prisma-registration-repository.ts';

const FAMILY_ROW = {
  id: '01963000-0000-7000-8000-000000000401',
  number: 'FAM-000001',
  name: 'Família dos Santos',
  address: 'Rua das Flores, 120',
  neighborhood: 'Jardim Esperança',
  postalCode: '69000-000',
  locationType: 'URBAN',
  phone: '(92) 98888-7777',
  createdAt: new Date('2026-10-26T12:00:00.000Z'),
};

interface FakeClientOptions {
  readonly findMany?: unknown;
  readonly count?: number;
  readonly findUnique?: unknown;
  readonly create?: unknown;
}

function setupClient(options: FakeClientOptions = {}) {
  const findMany = vi.fn().mockResolvedValue(options.findMany ?? []);
  const count = vi.fn().mockResolvedValue(options.count ?? 0);
  const findUnique = vi.fn().mockResolvedValue(options.findUnique ?? null);
  const create = vi.fn().mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ ...data, number: 'FAM-000001' }));
  const fakeClient = { family: { findMany, count, findUnique, create } };
  const repository = new PrismaRegistrationRepository(
    fakeClient as unknown as ConstructorParameters<typeof PrismaRegistrationRepository>[0],
  );
  return { repository, findMany, count, findUnique, create };
}

describe('PrismaRegistrationRepository (TF-01-02 / PB-03 / RF-CAD-01)', () => {
  it('builds the number and case-insensitive name search filters with pagination and name/id ordering', async () => {
    const { repository, findMany } = setupClient();

    await repository.listFamilies({ number: 'fam-000002', search: '  oliveira  ' }, { page: 2, pageSize: 10 });

    expect(findMany).toHaveBeenCalledOnce();
    expect(findMany).toHaveBeenCalledWith({
      where: { number: 'FAM-000002', name: { contains: 'oliveira', mode: 'insensitive' } },
      skip: 10,
      take: 10,
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });
  });

  it('counts with the same filter and lists with default pagination when none is informed', async () => {
    const { repository, findMany, count } = setupClient({ count: 4 });

    const total = await repository.countFamilies();
    await repository.listFamilies();

    expect(total).toBe(4);
    expect(count).toHaveBeenCalledWith({ where: {} });
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 0, take: 20, where: {} }));
  });

  it('maps rows to records keeping absent contact data explicit and converting createdAt to ISO', async () => {
    const { repository, findUnique } = setupClient({
      findUnique: { ...FAMILY_ROW, name: null, address: null, postalCode: null },
    });

    const found = await repository.findFamilyByNumber('FAM-000001');

    expect(findUnique).toHaveBeenCalledWith({ where: { number: 'FAM-000001' } });
    expect(found).toEqual({
      id: FAMILY_ROW.id,
      number: 'FAM-000001',
      name: null,
      address: null,
      neighborhood: 'Jardim Esperança',
      postalCode: null,
      locationType: 'URBAN',
      phone: '(92) 98888-7777',
      createdAt: '2026-10-26T12:00:00.000Z',
    });
  });

  it('creates the family without a client-supplied number and returns the assigned one', async () => {
    const { repository, create } = setupClient({ create: FAMILY_ROW });

    const created = await repository.createFamily({
      id: FAMILY_ROW.id,
      name: 'Família dos Santos',
      address: 'Rua das Flores, 120',
      neighborhood: 'Jardim Esperança',
      postalCode: '69000-000',
      locationType: 'URBAN',
      phone: '(92) 98888-7777',
      createdAt: '2026-10-26T12:00:00.000Z',
    });

    expect(create).toHaveBeenCalledWith({
      data: {
        id: FAMILY_ROW.id,
        name: 'Família dos Santos',
        address: 'Rua das Flores, 120',
        neighborhood: 'Jardim Esperança',
        postalCode: '69000-000',
        locationType: 'URBAN',
        phone: '(92) 98888-7777',
        createdAt: new Date('2026-10-26T12:00:00.000Z'),
      },
    });
    expect(created).toEqual({ ...FAMILY_ROW, createdAt: '2026-10-26T12:00:00.000Z' });
  });

  it('returns null when no family matches the number', async () => {
    const { repository, findUnique } = setupClient({ findUnique: null });

    await expect(repository.findFamilyByNumber('FAM-999999')).resolves.toBeNull();
    expect(findUnique).toHaveBeenCalledWith({ where: { number: 'FAM-999999' } });
  });
});
