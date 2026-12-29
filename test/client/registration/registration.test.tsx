import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from '../../../src/client/app.tsx';
import type { AuthProfile, AuthService } from '../../../src/client/auth/auth-state.ts';

function openRegistration(profile: AuthProfile = 'SOCIAL_ASSISTANCE') {
  const authService: AuthService = {
    getSession: async () => ({
      operator: { profiles: [profile], displayName: 'Synthetic', loginIdentifier: 'test' },
      expiresAt: '2099-10-25T12:30:00Z',
    }),
    getCsrfToken: () => 'synthetic',
    hasPendingSignOut: () => false,
    signIn: async () => ({ status: 'unavailable' }),
    signOut: async () => {},
  };
  window.history.replaceState({}, '', '/registration');
  render(<App authService={authService} />);
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState({}, '', '/login');
});

it('denies direct navigation for an operator without registration access', async () => {
  openRegistration('ADMIN');
  expect(await screen.findByText('Acesso não permitido')).toBeDefined();
});

it.each([401, 403])('handles a %i response during consultation', async (status) => {
  vi.stubGlobal('fetch', async () => Response.json({}, { status }));
  openRegistration();
  fireEvent.click(await screen.findByText('Buscar'));
  await screen.findByText(status === 401 ? 'Entrar' : 'Acesso não permitido');
});

it('keeps one key for a lost confirmation and the same submitted data', async () => {
  const keys: (string | null)[] = [];
  vi.stubGlobal('fetch', async (_url: string, request: RequestInit) => {
    keys.push(new Headers(request.headers).get('Idempotency-Key'));
    throw new Error('Network unavailable');
  });
  openRegistration();
  fireEvent.click(await screen.findByText('Nova família'));
  for (let i = 0; i < 2; i++) {
    fireEvent.click(screen.getByText('Salvar família'));
    await screen.findByRole('alert');
  }
  expect(keys).toHaveLength(2);
  expect(keys[0]).toBeTruthy();
  expect(keys[0]).toBe(keys[1]);
});

it('keeps the confirmation visible if the following member lookup fails', async () => {
  const family = {
    id: '0199a1b2-7c8a-7def-8123-456789abcdef', number: 'FAM-000001', name: 'Test',
    address: null, neighborhood: null, postalCode: null, phone: null, locationType: null,
  };
  vi.stubGlobal('fetch', async (path: string) => {
    if (path.endsWith('/families')) return Response.json(family, { status: 201 });
    if (path.endsWith('/persons')) return Response.json({ name: 'Ana', birthDate: null }, { status: 201 });
    throw new Error('Network unavailable');
  });
  openRegistration();
  fireEvent.click(await screen.findByText('Nova família'));
  fireEvent.click(screen.getByText('Salvar família'));
  fireEvent.click(await screen.findByText('Cadastrar pessoa'));
  expect((await screen.findByRole('alert')).textContent).toMatch(/cadastro foi salvo/i);
  expect(screen.getByText(/Cadastro de Ana concluído/)).toBeDefined();
});
