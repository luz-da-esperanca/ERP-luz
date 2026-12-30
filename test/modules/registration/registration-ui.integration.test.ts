// @vitest-environment jsdom
import { createElement } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, onTestFinished, vi } from 'vitest';
import { App } from '../../../src/client/app.tsx';
import { createHttpAuthService } from '../../../src/client/auth/http-auth-service.ts';
import { createApp } from '../../../src/server/app.ts';
import { createDatabase } from '../../../src/server/database.ts';
import { createPrismaPersistence } from '../../../src/server/persistence.ts';
import { createIsolatedDatabase } from '../../helpers/isolated-database.ts';
import { PASSWORD, provisionRegistrar } from './registration-fixtures.ts';

it('registers a family and person through the protected UI and recovers the link after reopening', async () => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error('An isolated test database is required.');
  const isolated = await createIsolatedDatabase(url);
  const db = createDatabase(isolated.connectionString);
  const server = createApp({ checkDatabase: db.check, persistence: createPrismaPersistence(db.client) });
  onTestFinished(async () => {
    cleanup();
    vi.unstubAllGlobals();
    await server.close();
    await db.close();
    await isolated.close();
  });
  const origin = await server.listen({ port: 0, host: '127.0.0.1' });
  const actor = await provisionRegistrar(db);
  // Node fetch needs an absolute URL and does not manage a browser cookie jar.
  const send = globalThis.fetch;
  let cookie = '';
  let dropFamilyResponse = true;
  vi.stubGlobal('fetch', async (path: string, init: RequestInit) => {
    const headers = new Headers(init.headers);
    headers.set('origin', origin);
    if (cookie) headers.set('cookie', cookie);
    const response = await send(new URL(path, origin), { ...init, headers });
    cookie = response.headers.get('set-cookie')?.split(';')[0] ?? cookie;
    if (dropFamilyResponse && path === '/api/v1/families' && response.status === 201) {
      dropFamilyResponse = false;
      await response.text();
      throw new Error('Lost response after commit');
    }
    return response;
  });
  const authService = createHttpAuthService();
  const login = await authService.signIn({ loginIdentifier: actor.login, password: PASSWORD });
  expect(login.status).toBe('authenticated');
  window.history.replaceState({}, '', '/hub');
  const view = render(createElement(App, { authService }));
  const change = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
  const click = async (name: string) => fireEvent.click(await screen.findByRole('button', { name }, { timeout: 3000 }));

  await click('Cadastro de famílias');
  await click('Nova família');
  change('Nome da família', 'Família Exemplo');
  change('Endereço', 'Rua Exemplo, 10');
  await click('Salvar família');
  await screen.findByRole('alert');
  change('Nome da família', 'Família Exemplo ');
  await click('Salvar família');
  await screen.findByText('Família cadastrada.');
  expect(await db.client.family.count()).toBe(1);
  await screen.findByText('FAM-000001');
  change('Nome completo', 'Ana Teste');
  change('Início do vínculo', '01/10/2025');
  await click('Cadastrar pessoa');
  await screen.findByText(/CPF próprio é obrigatório/);
  expect(document.activeElement).toBe(screen.getByLabelText('CPF'));
  change('CPF', '11111111111');
  await click('Cadastrar pessoa');
  await screen.findByText(/CPF próprio válido/);
  change('CPF', '012.345.678-90');
  await click('Cadastrar pessoa');
  await screen.findByText('Ana Teste');
  await screen.findByText('Nascimento desconhecido');
  expect(screen.queryByText(/titular/i)).toBeNull();

  view.unmount();
  render(createElement(App, { authService: createHttpAuthService() }));
  await screen.findByLabelText('Número ou nome da família');
  change('Número ou nome da família', 'FAM-000001');
  await click('Buscar');
  await click('FAM-000001 · Família Exemplo');
  await screen.findByText(/Rua Exemplo, 10/);
  await screen.findByText('Ana Teste');
  await screen.findByText(/01\/10\/2025/);
  await click('Ver dados de Ana Teste');
  await screen.findByText('Nascimento desconhecido');
  change('Nome completo', 'Outra pessoa');
  change('CPF', '01234567890');
  change('Início do vínculo', '01/10/2025');
  await click('Cadastrar pessoa');
  await screen.findByText(/CPF já cadastrado.*[Cc]onfira/);
  expect(document.activeElement).toBe(screen.getByLabelText('CPF'));
  expect(screen.getByDisplayValue('Outra pessoa')).toBeDefined();
  expect(await db.client.person.count()).toBe(1);

  await click('Ver dados de Ana Teste');
  await screen.findByRole('main', { busy: false });
  expect(screen.getByLabelText('CPF').hasAttribute('aria-invalid')).toBe(false);
}, 45_000);
