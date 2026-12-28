import { DEFAULT_PAGINATION, type Pagination } from '../../shared/pagination.ts';
import type { FamilyFilter, NewFamily, RegistrationRepositoryPort } from '../application/registration-service.ts';
import { normalizeFamilyFilter } from '../application/registration-service.ts';
import type { FamilyRecord } from '../domain/family-types.ts';

export class InMemoryRegistrationRepository implements RegistrationRepositoryPort {
  private families = new Map<string, FamilyRecord>();
  private numberSequence = 0n;

  async createFamily(record: NewFamily): Promise<FamilyRecord> {
    this.numberSequence += 1n;
    const saved: FamilyRecord = {
      ...record,
      number: `FAM-${this.numberSequence.toString().padStart(6, '0')}`,
    };
    this.families.set(saved.id, structuredClone(saved));
    return saved;
  }

  async findFamilyById(id: string): Promise<FamilyRecord | null> {
    const found = this.families.get(id);
    return found ? structuredClone(found) : null;
  }

  async findFamilyByNumber(number: string): Promise<FamilyRecord | null> {
    const found = [...this.families.values()].find((family) => family.number === number);
    return found ? structuredClone(found) : null;
  }

  async listFamilies(
    filter?: FamilyFilter,
    pagination: Pagination = DEFAULT_PAGINATION,
  ): Promise<readonly FamilyRecord[]> {
    const matched = this.matchFamilies(filter).sort(compareFamilies);
    const offset = (pagination.page - 1) * pagination.pageSize;
    return structuredClone(matched.slice(offset, offset + pagination.pageSize));
  }

  async countFamilies(filter?: FamilyFilter): Promise<number> {
    return this.matchFamilies(filter).length;
  }

  private matchFamilies(filter?: FamilyFilter): FamilyRecord[] {
    const normalized = normalizeFamilyFilter(filter);
    const search = normalized?.search?.toLowerCase();
    return [...this.families.values()].filter((family) =>
      (normalized?.number === undefined || family.number === normalized.number)
      && (search === undefined || (family.name ?? '').toLowerCase().includes(search)));
  }

  checkpoint(): () => void {
    const families = structuredClone(this.families);
    return () => {
      this.families = families;
    };
  }
}

function compareFamilies(a: FamilyRecord, b: FamilyRecord): number {
  if (a.name === null && b.name !== null) return 1;
  if (a.name !== null && b.name === null) return -1;
  if (a.name !== null && b.name !== null) {
    const byName = a.name.localeCompare(b.name);
    if (byName !== 0) return byName;
  }
  return a.id.localeCompare(b.id);
}
