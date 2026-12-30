export const ACCESS_PROFILES = [
  'COORDINATOR',
  'SOCIAL_ASSISTANCE',
  'PERIODIC_ACTIVITY',
  'POINT_IN_TIME_SERVICE',
  'STOCK_DISTRIBUTION',
  'BAZAR',
  'ADMIN',
] as const;

export type AccessProfile = (typeof ACCESS_PROFILES)[number];

export function isAccessProfile(value: unknown): value is AccessProfile {
  return ACCESS_PROFILES.some((profile) => profile === value);
}
