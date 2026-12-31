const UUID_V4_OR_V7_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[47][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const UUID_VERSION_INDEX = 14;
const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isUuidV4OrV7(value: unknown): value is string {
  return typeof value === 'string' && UUID_V4_OR_V7_REGEX.test(value);
}

export function isUuidV7(value: unknown): value is string {
  return isUuidV4OrV7(value) && value[UUID_VERSION_INDEX] === '7';
}

/**
 * Validates that a string is a real Gregorian calendar date in YYYY-MM-DD format (VAL-03).
 */
export function isValidIsoCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = ISO_DATE_REGEX.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Validates that a half-open period [startDate, endDate) has real calendar dates
 * and endDate > startDate when endDate is informed (VAL-04).
 */
export function isValidPeriod(startDate: string, endDate: string | null | undefined): boolean {
  if (!isValidIsoCalendarDate(startDate)) return false;
  if (endDate === null || endDate === undefined) return true;
  if (!isValidIsoCalendarDate(endDate)) return false;
  return startDate < endDate;
}
