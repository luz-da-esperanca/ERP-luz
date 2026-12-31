import { validationFailedError } from './errors.ts';

// PostgreSQL text cannot represent U+0000. Never silently change the submitted value.
export function rejectNullCharacters(fields: Record<string, unknown>): void {
  const errors = Object.entries(fields)
    .filter(([, value]) => typeof value === 'string' && value.includes('\0'))
    .map(([field]) => ({ field, code: 'INVALID_FORMAT', message: 'O campo contém um caractere inválido.' }));
  if (errors.length > 0) throw validationFailedError(errors);
}
