import { useEffect, useId, useRef, useState } from 'react';
import {
  getPerson, listMembers, RegistrationError, searchFamilies, type SavedRegistration,
  type Family, type Member, type Page,
} from './registration-api.ts';
import { REGISTRATION_TEXT_LIMIT } from '../../../modules/registration/domain/registration-limits.ts';
import { localDate, readRegistrationFields, useFieldErrors, type FieldError } from './registration-fields.tsx';
import { RegistrationForm } from './registration-form.tsx';
import './registration.css';

interface Props {
  csrfToken: string | null;
  onExit: () => void;
  onExpired: () => void;
  onDenied: () => void;
}

function Pagination({ page, totalPages, load }: { page: number; totalPages: number; load: (page: number) => void }) {
  if (totalPages < 2) return null;
  return <div className="registration-actions">
    <button type="button" disabled={page === 1} onClick={() => load(page - 1)}>Anterior</button>
    <span>{page} de {totalPages}</span>
    <button type="button" disabled={page === totalPages} onClick={() => load(page + 1)}>Próxima</button>
  </div>;
}

type PersonDetails = Awaited<ReturnType<typeof getPerson>>;

function birthLabel(date: string | null) {
  return date === null ? 'Nascimento desconhecido' : 'Nascimento em ' + localDate(date);
}

function RegistrationDetail({ label, children }: { label: string; children: string }) {
  const labelId = useId();
  return <div><dt id={labelId}>{label}</dt><dd aria-labelledby={labelId}>{children}</dd></div>;
}

function FamilyOverview({ family, members, load, details, showPerson }: {
  details: PersonDetails | null;
  showPerson: (id: string) => void;
  family: Family; members: Page<Member>; load: (page: number) => void;
}) {
  return <section>
    <span className="registration-number">{family.number}</span>
    <h2>{family.name ?? 'Família sem nome informado'}</h2>
    <dl className="registration-info">
      <RegistrationDetail label="Endereço">{family.address ?? 'Não informado'}</RegistrationDetail>
      <RegistrationDetail label="Bairro">{family.neighborhood ?? 'Não informado'}</RegistrationDetail>
      <RegistrationDetail label="CEP">{family.postalCode ?? 'Não informado'}</RegistrationDetail>
      <RegistrationDetail label="Localização">{family.locationType === null ? 'Não informada'
        : family.locationType === 'RURAL' ? 'Área rural' : 'Área urbana'}</RegistrationDetail>
      <RegistrationDetail label="Telefone">{family.phone ?? 'Não informado'}</RegistrationDetail>
    </dl>
    <h3>Pessoas vinculadas</h3>
    {!members.items.length && <p>Nenhuma pessoa vinculada.</p>}
    {members.items.map((member) => <article key={member.id}>
      <strong>{member.name}</strong>
      {member.links.map((link) => <p key={link.id}>
        {link.kinship && link.kinship + ' · '}Desde {localDate(link.start)}{link.end && ' até ' + localDate(link.end)}
      </p>)}
      <button type="button" aria-label={'Ver dados de ' + member.name} onClick={() => showPerson(member.id)}>
        Ver dados
      </button>
      {details?.id === member.id && <div>
        <p>{birthLabel(details.birthDate)}</p>
        <dl className="registration-info">
          <RegistrationDetail label="Telefone">{details.phone ?? 'Não informado'}</RegistrationDetail>
          <RegistrationDetail label="Sexo">{details.sex ?? 'Não informado'}</RegistrationDetail>
          <RegistrationDetail label="RG">{details.documentId ?? 'Não informado'}</RegistrationDetail>
          <RegistrationDetail label="Ocupação">{details.occupation ?? 'Não informada'}</RegistrationDetail>
          <RegistrationDetail label="Escolaridade">{details.educationLevel ?? 'Não informada'}</RegistrationDetail>
        </dl>
      </div>}
    </article>)}
    <Pagination {...members} load={load} />
  </section>;
}

type RegistrationScreen =
  | { kind: 'search' }
  | { kind: 'family' }
  | { kind: 'person'; family: Family; members: Page<Member> };

export function RegistrationPage({ csrfToken, onExit, onExpired, onDenied }: Props) {
  const [screen, setScreen] = useState<RegistrationScreen>({ kind: 'search' });
  const [results, setResults] = useState<Page<Family> | null>(null);
  const [term, setTerm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | FieldError>('');
  const fieldsetRef = useFieldErrors(typeof error === 'string' ? undefined : error.fields);
  const [notice, setNotice] = useState<{ message: string; birth?: string } | null>(null);
  const [details, setDetails] = useState<PersonDetails | null>(null);

  const isMounted = useRef(false);
  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  async function run(action: () => Promise<void>, operation: 'read' | 'save' = 'read') {
    if (busy) return;
    setBusy(true);
    setError('');
    setNotice(null);
    try {
      await action();
    } catch (failure) {
      if (!isMounted.current) return;
      if (failure instanceof RegistrationError && failure.status === 401) return onExpired();
      if (failure instanceof RegistrationError && failure.status === 403) return onDenied();
      const fallback = operation === 'read'
        ? 'Não foi possível concluir a consulta. Tente novamente.'
        : 'Não foi possível confirmar a operação. Tente novamente sem alterar os dados.';
      setError(failure instanceof RegistrationError && failure.status < 500 ? failure : fallback);
    } finally {
      setBusy(false);
    }
  }

  function switchScreen(next: RegistrationScreen) {
    setDetails(null);
    setScreen(next);
    setResults(null);
    setError('');
    setNotice(null);
  }

  function search(query: string, page: number) {
    void run(async () => {
      setResults(null);
      setResults(await searchFamilies(query, page));
      setTerm(query);
    });
  }

  function selectFamily(selected: Family) {
    void run(async () => {
      const people = await listMembers(selected.id, 1);
      switchScreen({ kind: 'person', family: selected, members: people });
    });
  }

  async function showConfirmation(saved: SavedRegistration) {
    if (!isMounted.current) return;
    if (saved.kind === 'family') {
      switchScreen({ kind: 'person', family: saved.family, members: { items: [], page: 1, totalPages: 0 } });
      setNotice({ message: 'Família cadastrada.' });
      return;
    }
    if (screen.kind !== 'person') return;
    setNotice({ message: 'Cadastro de ' + saved.name + ' concluído.', birth: birthLabel(saved.birthDate) });
    setDetails(null);
    try {
      setScreen({ ...screen, members: await listMembers(screen.family.id, 1) });
    } catch (failure) {
      if (failure instanceof RegistrationError && [401, 403].includes(failure.status)) throw failure;
      setError('O cadastro foi salvo. Volte à consulta para atualizar a lista.');
    }
  }

  return <main className="registration" aria-busy={busy}>
    <header>
      <h1>Cadastro de famílias</h1>
      <button type="button" onClick={onExit} disabled={busy}>Área inicial</button>
    </header>
    <fieldset ref={fieldsetRef} disabled={busy}>
      {screen.kind === 'search' ? <section>
        <h2>Consultar família</h2>
        <form onSubmit={(event) => {
          event.preventDefault();
          const result = readRegistrationFields(event.currentTarget);
          if (!result.fields) return setError(result.error);
          search(String(result.fields.query).trim(), 1);
        }}>
          <label>Número ou nome da família<input name="query" onChange={() => { setResults(null); setError(''); }}
            placeholder="FAM-000001" data-limit={REGISTRATION_TEXT_LIMIT} /></label>
          <div className="registration-actions">
            <button type="submit">Buscar</button>
            <button type="button" onClick={() => switchScreen({ kind: 'family' })}>Nova família</button>
          </div>
        </form>
        {results && <>
          {!results.items.length && <p>Nenhuma família encontrada.</p>}
          {results.items.map((row) => <button key={row.id} type="button" className="registration-result"
            onClick={() => selectFamily(row)}>{row.number} · {row.name ?? 'Sem nome informado'}</button>)}
          <Pagination {...results} load={(page) => search(term, page)} />
        </>}
      </section> : <>
        {screen.kind === 'person' && <FamilyOverview family={screen.family} members={screen.members} details={details}
          showPerson={(id) => void run(async () => setDetails(await getPerson(id)))}
          load={(page) => void run(async () => setScreen({ ...screen, members: await listMembers(screen.family.id, page) }))} />}
        <RegistrationForm key={screen.kind} family={screen.kind === 'person' ? screen.family : null} csrfToken={csrfToken} run={(action) => run(action, 'save')}
          onInvalid={(failure) => { setNotice(null); setError(failure); }}
          onSaved={showConfirmation} onCancel={() => switchScreen({ kind: 'search' })} />
      </>}
    </fieldset>
    {busy && <p role="status">Aguarde…</p>}
    {notice && <div role="status"><strong>{notice.message}</strong> {notice.birth && <span>{notice.birth}</span>}</div>}
    {error && <p id="registration-error" role="alert">{typeof error === 'string' ? error : error.message}</p>}
  </main>;
}
