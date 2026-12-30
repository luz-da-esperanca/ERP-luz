import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from '../../../src/client/app.tsx';
import type { AuthProfile, AuthService, AuthSession } from '../../../src/client/auth/auth-state.ts';

const UUID_V4 = '0199a1b2-7c8a-4def-8123-456789abcdef';
const family = {
  id: '0199a1b2-7c8a-7def-8123-456789abcdef', number: 'FAM-000001', name: null, createdAt: '2026-12-28T12:00:00.000Z',
  address: null, neighborhood: null, postalCode: null, phone: null, locationType: null,
};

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
  return authService;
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

it('requires explicit confirmation before starting a new operation after an idempotency conflict', async () => {
  const keys: (string | null)[] = [];
  vi.stubGlobal('fetch', async (_path: string, request: RequestInit) => {
    keys.push(new Headers(request.headers).get('Idempotency-Key'));
    if (keys.length === 1) throw new Error('Lost response');
    return Response.json({ code: 'IDEMPOTENCY_CONFLICT' }, { status: 409 });
  });
  openRegistration();
  fireEvent.click(await screen.findByText('Nova família'));
  fireEvent.click(screen.getByText('Salvar família'));
  await screen.findByRole('alert');
  fireEvent.change(screen.getByLabelText('Nome da família'), { target: { value: 'Outra família' } });
  fireEvent.click(screen.getByText('Salvar família'));
  expect((await screen.findByRole('alert')).textContent).toContain('já foi confirmada');
  expect(keys[1]).toBe(keys[0]);
  expect(screen.getByText('Salvar família').hasAttribute('disabled')).toBe(true);
  fireEvent.click(screen.getByText('Conferi os dados e quero iniciar outro cadastro'));
  expect(keys).toHaveLength(2);
  expect(screen.getByDisplayValue('Outra família')).toBeDefined();
  fireEvent.click(screen.getByText('Salvar família'));
  await screen.findByRole('alert');
  expect(keys[2]).toBeTruthy();
  expect(keys[2]).not.toBe(keys[1]);
});

it.each(['same', 'different', 'revoked', 'expired'])(
  'keeps the draft and operation only for the same authorized operator after revalidation (%s)',
  async (scenario) => {
    const keys: (string | null)[] = [];
    vi.stubGlobal('fetch', async (_path: string, request: RequestInit) => {
      keys.push(new Headers(request.headers).get('Idempotency-Key'));
      throw new Error('Lost response');
    });
    const auth = openRegistration();
    fireEvent.click(await screen.findByText('Nova família'));
    fireEvent.change(screen.getByLabelText('Nome da família'), { target: { value: 'Família Teste' } });
    fireEvent.click(screen.getByText('Salvar família'));
    await screen.findByRole('alert');

    let resolveSession: (value: AuthSession | null) => void;
    const refresh = new Promise<AuthSession | null>((resolve) => { resolveSession = resolve; });
    vi.spyOn(auth, 'getSession').mockReturnValueOnce(refresh);
    fireEvent(document, new Event('visibilitychange'));
    expect(screen.getByText('Verificando acesso')).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Salvar família' })).toBeNull();
    await act(async () => resolveSession(scenario === 'expired' ? null : {
      operator: {
        loginIdentifier: scenario === 'different' ? 'other' : 'test', displayName: 'Synthetic',
        profiles: [scenario === 'revoked' ? 'ADMIN' : 'SOCIAL_ASSISTANCE'],
      },
      expiresAt: '2099-10-25T12:30:00Z',
    }));

    if (scenario === 'same') {
      expect(screen.queryByDisplayValue('Família Teste')).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: 'Salvar família' }));
      await screen.findByRole('alert');
      expect(keys[1]).toBe(keys[0]);
    } else {
      expect(screen.queryByDisplayValue('Família Teste')).toBeNull();
      const title = scenario === 'expired' ? 'Acessar sistema'
        : scenario === 'revoked' ? 'Acesso não permitido' : 'Consultar família';
      expect(await screen.findByText(title)).toBeDefined();
    }
  },
);

it('does not submit a partially entered birth date as an unknown date', async () => {
  const fetch = vi.fn(async () => Response.json(family, { status: 201 }));
  vi.stubGlobal('fetch', fetch);
  openRegistration();
  fireEvent.click(await screen.findByText('Nova família'));
  fireEvent.click(screen.getByText('Salvar família'));
  const date = await screen.findByLabelText('Nascimento (opcional)');
  // jsdom has no native date editor. Browsers expose a partial entry as empty with badInput set.
  Object.defineProperty(date, 'validity', { value: { badInput: true } });
  fireEvent.click(screen.getByText('Cadastrar pessoa'));
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('alert').textContent).toMatch(/nascimento/);
  expect(document.activeElement).toBe(date);
});

it('shows the complementary field limits and rejects oversized values without silently truncating them', async () => {
  const fetch = vi.fn(async () => Response.json(family, { status: 201 }));
  vi.stubGlobal('fetch', fetch);
  openRegistration();
  fireEvent.click(await screen.findByText('Nova família'));
  fireEvent.click(screen.getByText('Salvar família'));
  fireEvent.click(await screen.findByText('Dados complementares'));
  for (const label of ['Parentesco', 'Sexo', 'RG', 'Ocupação', 'Escolaridade']) {
    const input = screen.getByLabelText(label);
    fireEvent.change(input, { target: { value: 'x'.repeat(151) } });
    fireEvent.click(screen.getByText('Cadastrar pessoa'));
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alert').textContent).toContain('150');
    expect(screen.getByDisplayValue('x'.repeat(151))).toBe(input);
    fireEvent.change(input, { target: { value: '' } });
  }
});

it.each([
  { id: UUID_V4 }, { id: '' }, { number: '' }, { locationType: 'UNKNOWN' },
  { createdAt: undefined }, { createdAt: 'invalid' },
  { number: 'FAM-000000' }, { number: 'FAM-0000001' }, { number: 'FAM-9223372036854775808' },
])('does not open a person form for an invalid family confirmation %o', async (invalid) => {
  vi.stubGlobal('fetch', async () => Response.json({ ...family, name: 'Test', ...invalid }, { status: 201 }));
  openRegistration();
  fireEvent.click(await screen.findByText('Nova família'));
  fireEvent.change(screen.getByLabelText('Nome da família'), { target: { value: 'Test' } });
  fireEvent.click(screen.getByText('Salvar família'));
  await screen.findByRole('main', { busy: false });
  expect(screen.getByRole('alert').textContent).toContain('Não foi possível confirmar');
  expect(screen.getByDisplayValue('Test')).toBeDefined();
  expect(screen.queryByText('Vincular pessoa')).toBeNull();
});

it.each(['FAM-1000000', 'FAM-9223372036854775807'])('accepts the canonical family number %s', async (number) => {
  vi.stubGlobal('fetch', async () => Response.json({ ...family, number }, { status: 201 }));
  openRegistration();
  fireEvent.click(await screen.findByText('Nova família'));
  fireEvent.click(screen.getByText('Salvar família'));
  await screen.findByText('Família cadastrada.');
  expect(screen.getByText(number)).toBeDefined();
});
