import { duplicateResourceError } from '../../shared/errors.ts';
import type { NewPerson } from '../domain/person.ts';
import { DEFAULT_PAGINATION, type Pagination } from '../../shared/pagination.ts';
import type { FamilyFilter, NewFamily, PersonFilter, RegistrationRepositoryPort } from '../application/registration-service.ts';
import { normalizeFamilyFilter } from '../application/registration-service.ts';
import { formatFamilyNumber, type FamilyRecord } from '../domain/family-types.ts';

export class InMemoryRegistrationRepository implements RegistrationRepositoryPort {
  private families = new Map<string, FamilyRecord>();
  private numberSequence = 0n;

  private persons = new Map<string, NewPerson>();

  async findPerson(id: string) {
    const person = this.persons.get(id);
    if (!person) return null;
    const { name, birthDate, sex, documentId, occupation, educationLevel, phone, familyLink } = person;
    return { id, name, birthDate, sex, documentId, occupation, educationLevel, phone, familyLinks: [familyLink] };
  }

  async listPersons(filter: PersonFilter, { page, pageSize }: Pagination) {
    const search = filter.search?.toLowerCase();
    const people = [...this.persons.values()].filter(({ name, familyLink }) =>
      (!filter.familyId || familyLink.familyId === filter.familyId) && (!search || name.toLowerCase().includes(search)));
    people.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
    const items = people.slice((page - 1) * pageSize, page * pageSize)
      .map(({ id, name, familyLink }) => ({ id, name, familyLinks: [familyLink] }));
    return { items, total: people.length };
  }

  async createPerson(person: NewPerson): Promise<void> {
    if ([...this.persons.values()].some((existing) => existing.cpf === person.cpf)) {
      throw duplicateResourceError('Já existe um registro com estes dados únicos.');
    }
    this.persons.set(person.id, structuredClone(person));
  }

  async createFamily(record: NewFamily): Promise<FamilyRecord> {
    this.numberSequence += 1n;
    const saved: FamilyRecord = {
      ...record,
      number: formatFamilyNumber(this.numberSequence),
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
    const persons = structuredClone(this.persons);
    const families = structuredClone(this.families);
    return () => {
      this.families = families;
      this.persons = persons;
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
