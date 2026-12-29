import { randomUUID } from 'node:crypto';
import { expect } from 'vitest';
import type { createApp } from '../../../src/server/app.ts';
import type { createDatabase } from '../../../src/server/database.ts';
import { hashPassword } from '../../../src/modules/access/infrastructure/password-hasher.ts';

export const PASSWORD = 'SyntheticFamilyPassword!123';
type TestDatabase = ReturnType<typeof createDatabase>;

export async function provisionRegistrar(database: TestDatabase, profile = 'SOCIAL_ASSISTANCE'): Promise<{ id: string; login: string }> {
  const id = randomUUID();
  const login = `family-${randomUUID()}`;
  const now = new Date();
  await database.client.user.create({
    data: {
      id,
      login,
      displayName: 'Synthetic Family Registrar',
      passwordHash: hashPassword(PASSWORD),
      status: 'ACTIVE',
      version: 1,
      createdAt: now,
      updatedAt: now,
      profiles: { create: { profile, assignedAt: now } },
    },
  });
  return { id, login };
}

export async function loginTo(app: Awaited<ReturnType<typeof createApp>>, actor: { login: string }) {
  const response = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { loginIdentifier: actor.login, password: PASSWORD },
  });
  expect(response.statusCode).toBe(200);
  return { authorization: `Bearer ${response.json<{ sessionToken: string }>().sessionToken}` };
}
