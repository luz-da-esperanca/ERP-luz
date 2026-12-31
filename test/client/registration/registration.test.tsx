import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { createHttpAuthService } from '../../../src/client/auth/http-auth-service.ts';
import { App } from '../../../src/client/app.tsx';
import type { AuthProfile, AuthService, AuthSession } from '../../../src/client/auth/auth-state.ts';

const UUID_V4 = '0199a1b2-7c8a-4def-8123-456789abcdef';
const family = {
  id: '0199a1b2-7c8a-7def-8123-456789abcdef', number: 'FAM-000001', name: null, createdAt: '2026-12-28T12:00:00.000Z',
  address: null, neighborhood: null, postalCode: null, phone: null, locationType: null,
};

const person = {
  id: '0199a1b2-7c8a-7def-8123-456789abcde1', name: 'Ana', birthDate: null, birthDateUnknown: true,
  familyLink: {
    id: '0199a1b2-7c8a-7def-8123-456789abcde2', familyId: family.id,
    startDate: '2025-10-01', endDate: null, kinship: null,
  },
};

function expectAccessibleError(control: HTMLElement) {
  expect(control.getAttribute('aria-invalid')).toBe('true');
  const description = control.getAttribute('aria-describedby');
  expect(document.getElementById(description ?? '')).toBe(screen.getByRole('alert'));
  expect(document.activeElement).toBe(control);
}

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

it('confirms a blank birth date as unknown even if the following lookup fails', async () => {
  vi.stubGlobal('fetch', async (path: string) => {
    if (path.endsWith('/families')) return Response.json(family, { status: 201 });
    if (path.endsWith('/persons')) return Response.json(person, { status: 201 });
    throw new Error('Network unavailable');
  });
  await startPersonRegistration();
  fireEvent.change(screen.getByLabelText('Nascimento (opcional)'), { target: { value: '   ' } });
  fireEvent.click(screen.getByText('Cadastrar pessoa'));
  expect((await screen.findByRole('alert')).textContent).toMatch(/cadastro foi salvo/i);
  expect(screen.getByText(/Cadastro de Ana concluído/)).toBeDefined();
  expect(screen.getByText('Nascimento desconhecido')).toBeDefined();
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
  fireEvent.change(date, { target: { value: '12/04/' } });
  fireEvent.click(screen.getByText('Cadastrar pessoa'));
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('alert').textContent).toMatch(/nascimento/);
  expectAccessibleError(date);
});

it('rejects oversized person fields without silently truncating them', async () => {
  const fetch = vi.fn(async () => Response.json(family, { status: 201 }));
  vi.stubGlobal('fetch', fetch);
  openRegistration();
  fireEvent.click(await screen.findByText('Nova família'));
  fireEvent.click(screen.getByText('Salvar família'));
  fireEvent.click(await screen.findByText('Dados complementares'));
  for (const label of ['Nome completo', 'Parentesco', 'Sexo', 'RG', 'Ocupação', 'Escolaridade']) {
    const input = screen.getByLabelText(label);
    fireEvent.change(input, { target: { value: 'x'.repeat(151) } });
    fireEvent.click(screen.getByText('Cadastrar pessoa'));
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alert').textContent).toContain('150');
    expect(screen.getByDisplayValue('x'.repeat(151))).toBe(input);
    expectAccessibleError(input);
    fireEvent.change(input, { target: { value: '' } });
  }
});

it.each([
  ['Nome da família', 150], ['Endereço', 200], ['Bairro', 100], ['Telefone', 20],
] as const)('preserves oversized %s for correction before saving a family', async (label, limit) => {
  const send = vi.fn();
  vi.stubGlobal('fetch', send);
  openRegistration();
  fireEvent.click(await screen.findByText('Nova família'));
  const input = screen.getByLabelText(label);
  const value = '1'.repeat(limit + 1);
  fireEvent.change(input, { target: { value } });
  fireEvent.click(screen.getByText('Salvar família'));
  expect(send).not.toHaveBeenCalled();
  expect(input.hasAttribute('maxlength')).toBe(false);
  expect(screen.getByDisplayValue(value)).toBe(input);
  expectAccessibleError(input);
  expect(screen.getByRole('alert').textContent).toContain(String(limit));
});

it('keeps the full family query and explains its length limit', async () => {
  const send = vi.fn();
  vi.stubGlobal('fetch', send);
  openRegistration();
  const query = await screen.findByLabelText('Número ou nome da família');
  fireEvent.change(query, { target: { value: 'x'.repeat(151) } });
  fireEvent.click(screen.getByText('Buscar'));
  expect(send).not.toHaveBeenCalled();
  expect(query.hasAttribute('maxlength')).toBe(false);
  expectAccessibleError(query);
  expect(screen.getByRole('alert').textContent).toContain('150');
});

async function startPersonRegistration() {
  openRegistration();
  fireEvent.click(await screen.findByText('Nova família'));
  fireEvent.click(screen.getByText('Salvar família'));
  fireEvent.change(await screen.findByLabelText('Nome completo'), { target: { value: 'Ana' } });
  fireEvent.change(screen.getByLabelText('Início do vínculo'), { target: { value: '01/10/2025' } });
  fireEvent.change(screen.getByLabelText('CPF'), { target: { value: '01234567890' } });
}

it('reveals and highlights the rejected complementary field without clearing valid entries', async () => {
  vi.stubGlobal('fetch', async (path: string) => path.endsWith('/families')
    ? Response.json(family, { status: 201 })
    : Response.json({ code: 'VALIDATION_FAILED', errors: [
      { field: 'phone', code: 'INVALID_FORMAT', message: 'Confira o telefone.' },
      { field: 'birthDate', code: 'INVALID_FORMAT', message: 'Confira o nascimento.' },
    ] }, { status: 422 }));
  await startPersonRegistration();
  const phone = screen.getByRole('textbox', { name: 'Telefone', hidden: true });
  fireEvent.change(phone, { target: { value: '123' } });
  fireEvent.click(screen.getByText('Cadastrar pessoa'));
  expect((await screen.findByRole('alert')).textContent).toContain('Confira o telefone.');
  expect(screen.getByDisplayValue('Ana')).toBeDefined();
  await waitFor(() => {
    expect(phone.closest('details')?.open).toBe(true);
    expectAccessibleError(phone);
  });
  expect(screen.getByLabelText('Nascimento (opcional)').getAttribute('aria-invalid')).toBe('true');
});

it.each([
  ['missing link', 201, { name: 'Ana', birthDate: null }],
  ['different family', 201, { ...person, familyLink: { ...person.familyLink, familyId: person.id } }],
  ['v4 person identifier', 201, { ...person, id: UUID_V4 }],
  ['v4 link identifier', 201, { ...person, familyLink: { ...person.familyLink, id: UUID_V4 } }],
  ['invalid identifier', 201, { ...person, id: 'invalid' }],
  ['inconsistent birth date', 201, { ...person, birthDateUnknown: false }],
  ['wrong start date', 201, { ...person, familyLink: { ...person.familyLink, startDate: '2025-09-01' } }],
  ['unconfirmed status', 202, person],
] as const)('keeps the draft and key after a faulty confirmation (%s)', async (_reason, status, response) => {
  const keys: (string | null)[] = [];
  vi.stubGlobal('fetch', async (path: string, init: RequestInit) => {
    if (path.endsWith('/families')) return Response.json(family, { status: 201 });
    if (path.includes('?')) return Response.json({ items: [], page: 1, totalPages: 0 });
    keys.push(new Headers(init.headers).get('Idempotency-Key'));
    return keys.length === 1 ? Response.json(response, { status }) : Response.json(person, { status: 201 });
  });
  await startPersonRegistration();
  fireEvent.click(screen.getByText('Cadastrar pessoa'));
  await screen.findByText(/Não foi possível confirmar/);
  expect(screen.getByDisplayValue('Ana')).toBeDefined();
  expect(screen.queryByText(/Cadastro de Ana concluído/)).toBeNull();
  fireEvent.click(screen.getByText('Cadastrar pessoa'));
  await screen.findByText(/Cadastro de Ana concluído/);
  expect(keys).toHaveLength(2);
  expect(keys[1]).toBe(keys[0]);
});

it.each([401, 403])('ignores a late %i after leaving registration during a save', async (status) => {
  let respond: (response: Response) => void;
  const pending = new Promise<Response>((resolve) => { respond = resolve; });
  vi.stubGlobal('fetch', () => pending);
  openRegistration();
  fireEvent.click(await screen.findByText('Nova família'));
  fireEvent.click(screen.getByText('Salvar família'));
  expect(screen.getByRole('status').textContent).toContain('Aguarde');
  window.history.pushState({}, '', '/hub');
  fireEvent(window, new PopStateEvent('popstate'));
  await screen.findByRole('heading', { name: 'Área inicial' });
  await act(async () => respond(Response.json({}, { status })));
  expect(window.location.pathname).toBe('/hub');
});

it.each([401, 403])('discards the person draft on a current %i during submission', async (status) => {
  vi.stubGlobal('fetch', async (path: string) => path.endsWith('/families')
    ? Response.json(family, { status: 201 }) : Response.json({}, { status }));
  await startPersonRegistration();
  fireEvent.click(screen.getByText('Cadastrar pessoa'));
  await screen.findByText(status === 401 ? 'Entrar' : 'Acesso não permitido');
  expect(screen.queryByDisplayValue('Ana')).toBeNull();
});

it('removes earlier family matches when the query changes and the next lookup fails', async () => {
  const send = vi.fn().mockResolvedValueOnce(Response.json({ items: [{ ...family, name: 'Test' }], page: 1, totalPages: 1 }))
    .mockRejectedValueOnce(new Error('Unavailable'));
  vi.stubGlobal('fetch', send);
  openRegistration();
  fireEvent.click(await screen.findByText('Buscar'));
  await screen.findByText('FAM-000001 · Test');
  fireEvent.change(screen.getByLabelText('Número ou nome da família'), { target: { value: 'Outra' } });
  fireEvent.click(screen.getByText('Buscar'));
  await screen.findByRole('alert');
  expect(screen.queryByText('FAM-000001 · Test')).toBeNull();
  expect(screen.getByRole('alert').textContent).toContain('consulta');
  expect(screen.getByDisplayValue('Outra')).toBeDefined();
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

it('accepts Brazilian dates and sends civil dates without swapping day and month', async () => {
  const send = vi.fn().mockResolvedValueOnce(Response.json(family, { status: 201 }))
    .mockRejectedValueOnce(new Error('Offline'));
  vi.stubGlobal('fetch', send);
  await startPersonRegistration();
  const birth = screen.getByLabelText('Nascimento (opcional)');
  fireEvent.change(birth, { target: { value: '29022024' } });
  fireEvent.blur(birth);
  expect(screen.getByDisplayValue('29/02/2024')).toBe(birth);
  fireEvent.click(screen.getByText('Cadastrar pessoa'));
  await screen.findByRole('alert');
  expect(send).toHaveBeenLastCalledWith('/api/v1/persons', expect.objectContaining({
    body: expect.stringContaining('"linkStartDate":"2025-10-01"'),
  }));
  expect(send).toHaveBeenLastCalledWith('/api/v1/persons', expect.objectContaining({
    body: expect.stringContaining('"birthDate":"2024-02-29"'),
  }));
});

it('rejects impossible civil dates without discarding the entry', async () => {
  const send = vi.fn().mockResolvedValueOnce(Response.json(family, { status: 201 }));
  vi.stubGlobal('fetch', send);
  await startPersonRegistration();
  const start = screen.getByLabelText('Início do vínculo');
  fireEvent.change(start, { target: { value: '31/04/2025' } });
  fireEvent.click(screen.getByText('Cadastrar pessoa'));
  expect(send).toHaveBeenCalledTimes(1);
  expectAccessibleError(start);
  expect(screen.getByDisplayValue('31/04/2025')).toBe(start);
  expect(screen.getByRole('alert').textContent).toContain('dd/mm/aaaa');
});

it('keeps the family draft and retry key until the normalized confirmation matches', async () => {
  const keys: (string | null)[] = [];
  const saved = { ...family, name: 'Exemplo', postalCode: '69000-000', locationType: 'RURAL' };
  vi.stubGlobal('fetch', async (_path: string, init: RequestInit) => {
    keys.push(new Headers(init.headers).get('Idempotency-Key'));
    const mismatch = [{ name: 'Outra' }, { postalCode: null }, { locationType: 'URBAN' }];
    return Response.json({ ...saved, ...mismatch[keys.length - 1] }, { status: 201 });
  });
  openRegistration();
  fireEvent.click(await screen.findByText('Nova família'));
  fireEvent.change(screen.getByLabelText('Nome da família'), { target: { value: ' Exemplo ' } });
  fireEvent.change(screen.getByLabelText('CEP'), { target: { value: '69000000' } });
  fireEvent.change(screen.getByLabelText('Localização'), { target: { value: 'RURAL' } });
  for (let attempt = 0; attempt < 3; attempt++) {
    fireEvent.click(screen.getByText('Salvar família'));
    await screen.findByText(/Não foi possível confirmar/);
    expect(screen.queryByText('Vincular pessoa')).toBeNull();
    expect(screen.getByDisplayValue('69000000')).toBeDefined();
  }
  fireEvent.click(screen.getByText('Salvar família'));
  await screen.findByText('Família cadastrada.');
  expect(screen.getByText('69000-000')).toBeDefined();
  expect(keys[0]).toBeTruthy();
  expect(new Set(keys).size).toBe(1);
});

it.each([undefined, null, 'Filha', 7])('rejects a mismatched kinship (%s) and retries the same link', async (kinship) => {
  const keys: (string | null)[] = [];
  vi.stubGlobal('fetch', async (path: string, init: RequestInit) => {
    if (path.endsWith('/families')) return Response.json(family, { status: 201 });
    if (path.includes('?')) return Response.json({ items: [], page: 1, totalPages: 0 });
    keys.push(new Headers(init.headers).get('Idempotency-Key'));
    const familyLink = { ...person.familyLink, kinship: keys.length === 1 ? kinship : 'Irmã' };
    return Response.json({ ...person, familyLink }, { status: 201 });
  });
  await startPersonRegistration();
  fireEvent.click(screen.getByText('Dados complementares'));
  fireEvent.change(screen.getByLabelText('Parentesco'), { target: { value: ' Irmã ' } });
  fireEvent.click(screen.getByText('Cadastrar pessoa'));
  await screen.findByRole('main', { busy: false });
  expect(screen.queryByText(/Cadastro de Ana concluído/)).toBeNull();
  expect(screen.getByRole('alert').textContent).toContain('Não foi possível confirmar');
  expect(screen.getByDisplayValue('Irmã')).toBeDefined();
  fireEvent.click(screen.getByText('Cadastrar pessoa'));
  await screen.findByText(/Cadastro de Ana concluído/);
  expect(keys[0]).toBeTruthy();
  expect(keys[1]).toBe(keys[0]);
});

it('explains a duplicate family without blaming a CPF or discarding the draft', async () => {
  vi.stubGlobal('fetch', async () => Response.json({ code: 'DUPLICATE_RESOURCE' }, { status: 409 }));
  openRegistration();
  fireEvent.click(await screen.findByText('Nova família'));
  fireEvent.change(screen.getByLabelText('Nome da família'), { target: { value: 'Exemplo' } });
  fireEvent.click(screen.getByText('Salvar família'));
  const alert = await screen.findByRole('alert');
  expect(alert.textContent).toMatch(/família/i);
  expect(alert.textContent).not.toContain('CPF');
  expect(screen.getByDisplayValue('Exemplo')).toBeDefined();
});

it.each(['person', 'link'])('rejects a non-v7 %s identifier when loading family members', async (scope) => {
  const member = {
    name: person.name, id: scope === 'person' ? UUID_V4 : person.id,
    familyLinks: [{ ...person.familyLink, id: scope === 'link' ? UUID_V4 : person.familyLink.id }],
  };
  vi.stubGlobal('fetch', async (path: string) => Response.json({
    items: path.includes('families?') ? [family] : [member], page: 1, totalPages: 1,
  }));
  openRegistration();
  fireEvent.click(await screen.findByText('Buscar'));
  fireEvent.click(await screen.findByText(/FAM-000001/));
  await screen.findByRole('main', { busy: false });
  expect(screen.queryByText('Vincular pessoa')).toBeNull();
  expect(screen.getByRole('alert').textContent).toContain('consulta');
});

it.each(['FAM-1000000', 'FAM-9223372036854775807'])('accepts the canonical family number %s', async (number) => {
  vi.stubGlobal('fetch', async () => Response.json({ ...family, number }, { status: 201 }));
  openRegistration();
  fireEvent.click(await screen.findByText('Nova família'));
  fireEvent.click(screen.getByText('Salvar família'));
  await screen.findByText('Família cadastrada.');
  expect(screen.getByText(number)).toBeDefined();
});

it('displays pasted ISO dates in Brazilian order on blur and submission without blur', async () => {
  const send = vi.fn().mockResolvedValueOnce(Response.json(family, { status: 201 }))
    .mockRejectedValueOnce(new Error('Offline'));
  vi.stubGlobal('fetch', send);
  await startPersonRegistration();
  const birth = screen.getByLabelText('Nascimento (opcional)');
  const start = screen.getByLabelText('Início do vínculo');
  fireEvent.change(birth, { target: { value: '1990-04-12' } });
  fireEvent.blur(birth);
  fireEvent.change(start, { target: { value: '2025-10-01' } });
  if (!(start instanceof HTMLInputElement) || !start.form) throw new Error('Missing registration form.');
  fireEvent.submit(start.form);
  await screen.findByRole('alert');
  expect(screen.getByDisplayValue('12/04/1990')).toBe(birth);
  expect(screen.getByDisplayValue('01/10/2025')).toBe(start);
  expect(send).toHaveBeenLastCalledWith('/api/v1/persons', expect.objectContaining({
    body: expect.stringContaining('"birthDate":"1990-04-12"'),
  }));
});

it('does not display details returned for another member', async () => {
  const otherId = '0199a1b2-7c8a-7def-8123-456789abcde8';
  const members = [person.id, otherId].map((id) => ({
    id, name: id === person.id ? 'Ana' : 'Bia', familyLinks: [person.familyLink],
  }));
  vi.stubGlobal('fetch', async (path: string) => {
    if (path.includes('families?')) return Response.json({ items: [family], page: 1, totalPages: 1 });
    if (path.includes('persons?')) return Response.json({ items: members, page: 1, totalPages: 1 });
    return Response.json({
      id: otherId, birthDate: null, phone: null, sex: null, occupation: 'Artesã', documentId: null, educationLevel: null,
    });
  });
  openRegistration();
  fireEvent.click(await screen.findByText('Buscar'));
  fireEvent.click(await screen.findByText(/FAM-000001/));
  fireEvent.click(await screen.findByRole('button', { name: 'Ver dados de Ana' }));
  await screen.findByRole('main', { busy: false });
  expect(screen.queryByText('Artesã')).toBeNull();
  expect(screen.getByRole('alert').textContent).toContain('consulta');
});

it('checks the server at the idle deadline and retains the draft and retry key only while authorized', async () => {
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date('2026-10-25T12:00:00Z'));
    const keys: (string | null)[] = [];
    const checks: (string | null)[] = [];
    const session = (expiresAt: string) => Response.json({
      user: { loginIdentifier: 'test', displayName: 'Synthetic', profiles: ['SOCIAL_ASSISTANCE'] },
      expiresAt, csrfToken: 'synthetic',
    });
    const authService = createHttpAuthService({ fetchClient: async (_path, init) => {
      checks.push(new Headers(init.headers).get('X-Session-Check'));
      if (checks.length === 1) return session('2026-10-25T12:01:00Z');
      if (checks.length === 2) return session('2026-10-25T12:01:30Z');
      return Response.json({ code: 'AUTH_REQUIRED' }, { status: 401 });
    } });
    vi.stubGlobal('fetch', async (_path: string, init: RequestInit) => {
      keys.push(new Headers(init.headers).get('Idempotency-Key'));
      throw new Error('Lost response');
    });
    window.history.replaceState({}, '', '/registration');
    await act(async () => { render(<App authService={authService} />); });
    fireEvent.click(screen.getByText('Nova família'));
    fireEvent.change(screen.getByLabelText('Nome da família'), { target: { value: 'Família Teste' } });
    await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
    const submit = () => act(async () => { fireEvent.click(screen.getByText('Salvar família')); });
    await submit();
    await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
    expect(window.location.pathname).toBe('/registration');
    expect(checks).toEqual([null, 'passive']);
    expect(screen.getByDisplayValue('Família Teste')).toBeTruthy();
    await submit();
    expect(keys[0]).toBeTruthy();
    expect(keys[1]).toBe(keys[0]);
    await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
    expect(window.location.pathname).toBe('/login');
    expect(screen.queryByDisplayValue('Família Teste')).toBeNull();
  } finally {
    vi.useRealTimers();
  }
});
