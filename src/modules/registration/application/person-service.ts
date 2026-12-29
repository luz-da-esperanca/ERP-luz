import { resourceNotFoundError } from '../../shared/errors.ts';
import { currentBusinessDateInSaoPaulo, generateUuidV7, isUuidV4OrV7 } from '../../shared/identifiers-and-time.ts';
import { buildPage, type Pagination } from '../../shared/pagination.ts';
import { validatePerson } from '../domain/person.ts';
import type { PersonFilter, RegistrationServiceDependencies } from './registration-service.ts';

export class PersonService {
  private readonly deps: RegistrationServiceDependencies;

  constructor(deps: RegistrationServiceDependencies) {
    this.deps = deps;
  }

  async get(id: string) {
    const person = isUuidV4OrV7(id) ? await this.deps.repository.findPerson(id) : null;
    if (!person) throw resourceNotFoundError('Pessoa não encontrada.');
    return { ...person, birthDateUnknown: person.birthDate === null };
  }

  async list(filter: PersonFilter, pagination: Pagination) {
    const { items, total } = await this.deps.repository.listPersons(filter, pagination);
    return buildPage(items, total, pagination);
  }

  async register(actorId: string, operationId: string, input: Record<string, unknown>) {
    const now = this.deps.clock?.() ?? new Date();
    const { fields, link, cpf } = validatePerson(input, currentBusinessDateInSaoPaulo(now));
    return this.deps.transactions(({ repository, auditTrail, idempotency }) => idempotency.execute({
      actorId, operationId, operationType: 'CREATE_PERSON',
      payload: { fields, link },
      secret: cpf,
      run: async () => {
        if (!await repository.findFamilyById(link.familyId)) throw resourceNotFoundError('Família não encontrada.');
        const id = generateUuidV7(now.getTime());
        const familyLink = { ...link, id: generateUuidV7(now.getTime()), endDate: null };
        await repository.createPerson({ ...fields, id, cpf, familyLink, createdAt: now.toISOString() });
        const identity = { id, name: fields.name, birthDate: fields.birthDate, birthDateUnknown: fields.birthDate === null };
        const audit = { actorId, operationId, factDate: link.startDate, action: 'CREATE', before: null } as const;
        await auditTrail.record({ ...audit, entityType: 'PERSON', entityId: id, after: identity });
        await auditTrail.record({
          ...audit, entityType: 'FAMILY_LINK', entityId: familyLink.id, after: { ...familyLink, personId: id },
        });
        return { statusCode: 201, body: { ...identity, familyLink } };
      },
    }));
  }
}
