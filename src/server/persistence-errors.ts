import { Prisma } from './generated/prisma/client.ts';
import { ApplicationError, duplicateResourceError } from '../modules/shared/errors.ts';

const UNAVAILABLE_CODES = new Set(['P1000', 'P1001', 'P1002', 'P1008', 'P1017', 'P2024', 'P2037']);

export function translatePersistenceError(error: unknown): ApplicationError | undefined {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') return duplicateResourceError('Já existe um registro com estes dados únicos.');
    // P2028 also covers programming errors such as using an already committed transaction.
    const expired = error.code === 'P2028'
      && typeof error.meta?.timeout === 'number' && typeof error.meta.timeTaken === 'number';
    if (!expired && !UNAVAILABLE_CODES.has(error.code)) return undefined;
  } else if (!(error instanceof Prisma.PrismaClientInitializationError)) {
    return undefined;
  }
  return new ApplicationError({ status: 503, code: 'SERVICE_UNAVAILABLE',
    detail: 'O serviço está temporariamente indisponível. Tente novamente mais tarde.' });
}
