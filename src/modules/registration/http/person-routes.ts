import type { FastifyInstance } from 'fastify';
import type { AuthGuard } from '../../access/http/access-routes.ts';
import { requireIdempotencyKey } from '../../shared/audit-and-idempotency.ts';
import {
  readIdentifierFilter, readJsonBody, readPagination, readQuery, readRouteIdentifier, readStringFilter,
} from '../../shared/http/request-validation.ts';
import type { PersonService } from '../application/person-service.ts';

// Standalone registration has no verified point-in-time service context.
const REGISTRAR_PROFILES = ['SOCIAL_ASSISTANCE'] as const;

export function registerPersonRoutes(app: FastifyInstance, service: PersonService, authGuard: AuthGuard) {
  app.get('/api/v1/persons', async (request) => {
    await authGuard.requireProfiles(request, REGISTRAR_PROFILES);
    const query = readQuery(request.query, ['search', 'familyId', 'page', 'pageSize']);
    const search = readStringFilter(query.search, 150);
    const familyId = readIdentifierFilter(query.familyId);
    return service.list({ ...(search && { search }), ...(familyId && { familyId }) }, readPagination(query));
  });

  app.get('/api/v1/persons/:id', async (request) => {
    await authGuard.requireProfiles(request, REGISTRAR_PROFILES);
    return service.get(readRouteIdentifier(request.params));
  });

  app.post('/api/v1/persons', async (request, reply) => {
    const principal = await authGuard.requireProfiles(request, REGISTRAR_PROFILES);
    const key = requireIdempotencyKey(request.headers['idempotency-key']);
    const body = readJsonBody(request.body, [
      'name', 'cpf', 'birthDate', 'familyId', 'kinship', 'linkStartDate',
      'sex', 'documentId', 'occupation', 'educationLevel', 'phone',
    ]);
    const result = await service.register(principal.user.id, key, body);
    return reply.code(result.statusCode).send(result.body);
  });
}
