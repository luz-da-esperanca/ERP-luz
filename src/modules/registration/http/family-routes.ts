import type { FastifyInstance } from 'fastify';
import type { AccessProfile } from '../../access/domain/access-types.ts';
import type { AuthGuard } from '../../access/http/access-routes.ts';
import { requireIdempotencyKey } from '../../shared/audit-and-idempotency.ts';
import {
  readJsonBody,
  readPagination,
  readQuery,
  readRouteIdentifier,
  readRouteParameter,
  readStringFilter,
} from '../../shared/http/request-validation.ts';
import type { RegistrationService } from '../application/registration-service.ts';

const READ_FAMILIES_PROFILES: readonly AccessProfile[] = [
  'COORDINATOR',
  'SOCIAL_ASSISTANCE',
  'PERIODIC_ACTIVITY',
  'POINT_IN_TIME_SERVICE',
  'STOCK_DISTRIBUTION',
];

const WRITE_FAMILIES_PROFILES: readonly AccessProfile[] = ['COORDINATOR', 'SOCIAL_ASSISTANCE'];

const FAMILY_NUMBER_ROUTE = '/api/v1/families/number/:number';

export function registerFamilyRoutes(
  app: FastifyInstance,
  registrationService: RegistrationService,
  authGuard: AuthGuard,
): void {
  app.get('/api/v1/families', async (request, reply) => {
    await authGuard.requireProfiles(request, READ_FAMILIES_PROFILES);
    const query = readQuery(request.query, ['number', 'search', 'page', 'pageSize']);
    const number = readStringFilter(query.number, 23);
    const search = readStringFilter(query.search, 150);

    const page = await registrationService.listFamilies({
      ...(number ? { number } : {}),
      ...(search ? { search } : {}),
    }, readPagination(query));
    return reply.code(200).send(page);
  });

  app.get(FAMILY_NUMBER_ROUTE, async (request, reply) => {
    await authGuard.requireProfiles(request, READ_FAMILIES_PROFILES);
    const family = await registrationService.getFamilyByNumber(readRouteParameter(request.params, 'number'));
    return reply.code(200).send(family);
  });

  app.get('/api/v1/families/:id', async (request, reply) => {
    await authGuard.requireProfiles(request, READ_FAMILIES_PROFILES);
    const family = await registrationService.getFamilyById(readRouteIdentifier(request.params));
    return reply.code(200).send(family);
  });

  app.post('/api/v1/families', async (request, reply) => {
    const principal = await authGuard.requireProfiles(request, WRITE_FAMILIES_PROFILES);
    const operationId = requireIdempotencyKey(request.headers['idempotency-key']);
    const body = readJsonBody(request.body, ['name', 'address', 'neighborhood', 'postalCode', 'locationType', 'phone']);

    const result = await registrationService.createFamily({
      actorId: principal.user.id,
      operationId,
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.address !== undefined ? { address: body.address } : {}),
      ...(body.neighborhood !== undefined ? { neighborhood: body.neighborhood } : {}),
      ...(body.postalCode !== undefined ? { postalCode: body.postalCode } : {}),
      ...(body.locationType !== undefined ? { locationType: body.locationType } : {}),
      ...(body.phone !== undefined ? { phone: body.phone } : {}),
    });

    return reply.code(result.statusCode).send(result.body);
  });
}
