import { PHONE_MAX_LENGTH } from './registration-limits.ts';
import type { FieldValidationError } from '../../shared/errors.ts';

const PHONE_MIN_LENGTH = 8;
const PHONE_ALLOWED_CHARACTERS = /^[0-9()+ -]+$/;

export function readOptionalText(
  value: unknown,
  field: string,
  maxLength: number,
  errors: FieldValidationError[],
): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') {
    errors.push({ field, code: 'INVALID_FORMAT', message: 'Informe um texto para este campo.' });
    return null;
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  if (trimmed.includes('\u0000')) {
    errors.push({ field, code: 'INVALID_FORMAT', message: 'Este campo contém caracteres inválidos.' });
    return null;
  }
  if (trimmed.length > maxLength) {
    errors.push({ field, code: 'INVALID_LENGTH', message: `Este campo deve ter no máximo ${maxLength} caracteres.` });
    return null;
  }
  return trimmed;
}

export function readPhone(value: unknown, errors: FieldValidationError[]): string | null {
  const text = readOptionalText(value, 'phone', PHONE_MAX_LENGTH, errors);
  if (text === null) return null;
  if (!PHONE_ALLOWED_CHARACTERS.test(text) || !/\d/.test(text) || text.length < PHONE_MIN_LENGTH) {
    errors.push({
      field: 'phone',
      code: 'INVALID_FORMAT',
      message: 'Informe um telefone de 8 a 20 caracteres com pelo menos um dígito. Use apenas dígitos, parênteses, hífen, sinal de mais ou espaço.',
    });
    return null;
  }
  return text;
}
