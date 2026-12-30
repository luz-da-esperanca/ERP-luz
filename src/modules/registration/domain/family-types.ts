import { ADDRESS_MAX_LENGTH, NEIGHBORHOOD_MAX_LENGTH, REGISTRATION_TEXT_LIMIT } from './registration-limits.ts';
import { readOptionalText, readPhone } from './registration-fields.ts';
import { validationFailedError, type FieldValidationError } from '../../shared/errors.ts';

const FAMILY_LOCATION_TYPES = ['URBAN', 'RURAL'] as const;
export type FamilyLocationType = typeof FAMILY_LOCATION_TYPES[number];

const POSTAL_CODE_LENGTH = 8;
const POSTAL_CODE_PATTERN = /^\d{5}-?\d{3}$/;

const MAX_FAMILY_SEQUENCE = 9_223_372_036_854_775_807n;

export function formatFamilyNumber(sequence: bigint) {
  return 'FAM-' + sequence.toString().padStart(6, '0');
}

export function isCanonicalFamilyNumber(value: string) {
  const digits = /^FAM-(\d{6,19})$/.exec(value)?.[1];
  if (!digits) return false;
  const sequence = BigInt(digits);
  return sequence > 0n && sequence <= MAX_FAMILY_SEQUENCE && formatFamilyNumber(sequence) === value;
}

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
    name: readOptionalText(input.name, 'name', REGISTRATION_TEXT_LIMIT, errors),
    address: readOptionalText(input.address, 'address', ADDRESS_MAX_LENGTH, errors),
    neighborhood: readOptionalText(input.neighborhood, 'neighborhood', NEIGHBORHOOD_MAX_LENGTH, errors),
    postalCode: readPostalCode(input.postalCode, errors),
    locationType: readLocationType(input.locationType, errors),
    phone: readPhone(input.phone, errors),
  };

  if (errors.length > 0) throw validationFailedError(errors);
  return fields;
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
