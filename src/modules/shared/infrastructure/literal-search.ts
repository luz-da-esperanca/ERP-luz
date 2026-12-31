// PostgreSQL ILIKE treats percent, underscore and backslash as pattern characters.
export function literalSearch(value: string) {
  return { contains: value.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' } as const;
}
