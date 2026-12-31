import { describe, expect, it } from 'vitest';
import { ApplicationError } from '../../../src/modules/shared/errors.ts';
import { validateCreateFamilyFields } from '../../../src/modules/registration/domain/family-types.ts';

function expectValidationFailure(run: () => unknown, field: string): ApplicationError {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(ApplicationError);
    const applicationError = error as ApplicationError;
    expect(applicationError.status).toBe(422);
    expect(applicationError.code).toBe('VALIDATION_FAILED');
    expect(applicationError.errors?.map((entry) => entry.field)).toContain(field);
    return applicationError;
  }
  throw new Error(`Expected family field "${field}" to be rejected.`);
}

describe('Family registration domain (TF-01-02 / PB-03 / RF-CAD-01)', () => {
  it('normalizes a complete family registration into explicit stored fields', () => {
    const fields = validateCreateFamilyFields({
      name: '  Família dos Santos  ',
      address: '  Rua das Flores, 120  ',
      neighborhood: '  Jardim Esperança  ',
      postalCode: '69000-000',
      locationType: 'URBAN',
      phone: '(92) 98888-7777',
    });

    expect(fields).toEqual({
      name: 'Família dos Santos',
      address: 'Rua das Flores, 120',
      neighborhood: 'Jardim Esperança',
      postalCode: '69000-000',
      locationType: 'URBAN',
      phone: '(92) 98888-7777',
    });
  });

  it('keeps every absent family field explicitly absent instead of inventing a value', () => {
    expect(validateCreateFamilyFields({})).toEqual({
      name: null,
      address: null,
      neighborhood: null,
      postalCode: null,
      locationType: null,
      phone: null,
    });
    expect(validateCreateFamilyFields({
      name: '   ',
      address: undefined,
      neighborhood: null,
      postalCode: '',
      locationType: null,
      phone: '   ',
    })).toEqual({
      name: null,
      address: null,
      neighborhood: null,
      postalCode: null,
      locationType: null,
      phone: null,
    });
  });

  it('rejects malformed family fields instead of silently dropping the informed value', () => {
    expectValidationFailure(() => validateCreateFamilyFields({ name: 42 }), 'name');
    expectValidationFailure(() => validateCreateFamilyFields({ name: '  ' + 'x'.repeat(151) + '  ' }), 'name');
    expectValidationFailure(() => validateCreateFamilyFields({ address: 'x'.repeat(201) }), 'address');
    expectValidationFailure(() => validateCreateFamilyFields({ neighborhood: 'x'.repeat(101) }), 'neighborhood');
    expectValidationFailure(() => validateCreateFamilyFields({ postalCode: '69000' }), 'postalCode');
    expectValidationFailure(() => validateCreateFamilyFields({ postalCode: '69000-00a' }), 'postalCode');
    expectValidationFailure(() => validateCreateFamilyFields({ locationType: 'SUBURBAN' }), 'locationType');
    expectValidationFailure(() => validateCreateFamilyFields({ phone: '12' }), 'phone');
    expectValidationFailure(() => validateCreateFamilyFields({ phone: 'call-me' }), 'phone');
  });

  it('rejects NUL characters in free-text family fields without storing truncated values', () => {
    for (const field of ['name', 'address', 'neighborhood'] as const) {
      const error = expectValidationFailure(
        () => validateCreateFamilyFields({ [field]: `Valor\u0000com nulo` }),
        field,
      );
      expect(error.errors).toContainEqual(expect.objectContaining({ field, code: 'INVALID_FORMAT' }));
    }
  });
});
