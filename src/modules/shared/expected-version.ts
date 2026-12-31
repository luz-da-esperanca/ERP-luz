import { validationFailedError } from './errors.ts';

export function requirePositiveIntegerVersion(version: unknown): number {
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw validationFailedError([
      {
        field: 'version',
        code: 'INVALID_FORMAT',
        message: 'A versão do registro é obrigatória e deve ser um número inteiro positivo.',
      },
    ]);
  }
  return version;
}
