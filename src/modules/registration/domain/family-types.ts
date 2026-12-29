import { validationFailedError, type FieldValidationError } from '../../shared/errors.ts';

const FAMILY_LOCATION_TYPES = ['URBAN', 'RURAL'] as const;
export type FamilyLocationType = typeof FAMILY_LOCATION_TYPES[number];

const NAME_MAX_LENGTH = 150;
const ADDRESS_MAX_LENGTH = 200;
const NEIGHBORHOOD_MAX_LENGTH = 100;
const POSTAL_CODE_LENGTH = 8;
const PHONE_MIN_LENGTH = 8;
const PHONE_MAX_LENGTH = 20;
const PHONE_ALLOWED_CHARACTERS = /^[0-9()+ -]+$/;
const POSTAL_CODE_PATTERN = /^\d{5}-?\d{3}$/;

export interface FamilyFields {
  readonly name: string | null;
  readonly address: string | null;
  readonly neighborhood: string | null;
  readonly postalCode: string | null;
  readonly locationType: FamilyLocationType | null;
  readonly phone: string | null;
}

export interface FamilyRecord extends FamilyFields {
  readonly id: string;
  readonly number: string;
  readonly createdAt: string;
}

export type FamilyView = FamilyRecord;

export function validateCreateFamilyFields(input: {
  readonly name?: unknown;
  readonly address?: unknown;
  readonly neighborhood?: unknown;
  readonly postalCode?: unknown;
  readonly locationType?: unknown;
  readonly phone?: unknown;
}): FamilyFields {
  const errors: FieldValidationError[] = [];
  const fields: FamilyFields = {
    name: readOptionalText(input.name, 'name', NAME_MAX_LENGTH, errors),
    address: readOptionalText(input.address, 'address', ADDRESS_MAX_LENGTH, errors),
    neighborhood: readOptionalText(input.neighborhood, 'neighborhood', NEIGHBORHOOD_MAX_LENGTH, errors),
    postalCode: readPostalCode(input.postalCode, errors),
    locationType: readLocationType(input.locationType, errors),
    phone: readPhone(input.phone, errors),
  };

  if (errors.length > 0) throw validationFailedError(errors);
  return fields;
}

function readOptionalText(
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
  if (trimmed.length > maxLength) {
    errors.push({ field, code: 'INVALID_LENGTH', message: `Este campo deve ter no máximo ${maxLength} caracteres.` });
    return null;
  }
  return trimmed;
}

function readPostalCode(value: unknown, errors: FieldValidationError[]): string | null {
  const text = readOptionalText(value, 'postalCode', 32, errors);
  if (text === null) return null;
  if (!POSTAL_CODE_PATTERN.test(text)) {
    errors.push({
      field: 'postalCode',
      code: 'INVALID_FORMAT',
      message: 'Informe o CEP com 8 algarismos, no formato 00000-000.',
    });
    return null;
  }
  const digits = text.replace(/\D/g, '');
  return `${digits.slice(0, POSTAL_CODE_LENGTH - 3)}-${digits.slice(POSTAL_CODE_LENGTH - 3)}`;
}

function readLocationType(value: unknown, errors: FieldValidationError[]): FamilyLocationType | null {
  if (value === undefined || value === null) return null;
  const match = FAMILY_LOCATION_TYPES.find((candidate) => candidate === value);
  if (match === undefined) {
    errors.push({
      field: 'locationType',
      code: 'INVALID_ENUM',
      message: 'Informe URBAN para localização urbana ou RURAL para localização rural.',
    });
    return null;
  }
  return match;
}

function readPhone(value: unknown, errors: FieldValidationError[]): string | null {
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
