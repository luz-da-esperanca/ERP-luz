import { useRef, useState, type FormEvent } from 'react';
import {
  getPerson, listMembers, RegistrationError, saveRegistration, searchFamilies,
  type Family, type Member, type Page,
} from './registration-api.ts';
import { FamilyFields, PersonFields } from './registration-fields.tsx';
import './registration.css';

interface Props {
  csrfToken: string | null;
  onExit: () => void;
  onExpired: () => void;
  onDenied: () => void;
}

function localDate(date: string) {
  return date.split('-').reverse().join('/');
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

function FamilyOverview({ family, members, load, details, showPerson }: {
  details: PersonDetails | null;
  showPerson: (id: string) => void;
  family: Family; members: Page<Member> | null; load: (page: number) => void;
}) {
  return <section>
    <span className="registration-number">{family.number}</span>
    <h2>{family.name ?? 'Família sem nome informado'}</h2>
    <p>{[family.address, family.neighborhood, family.postalCode].filter(Boolean).join(' · ') || 'Endereço não informado'}</p>
    {family.locationType && <p>{family.locationType === 'RURAL' ? 'Área rural' : 'Área urbana'}</p>}
    <p>{family.phone ?? 'Telefone não informado'}</p>
    <h3>Pessoas vinculadas</h3>
    {members && <>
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
          {details.phone && <p>Telefone · {details.phone}</p>}
          {details.sex && <p>Sexo · {details.sex}</p>}
          {details.documentId && <p>RG · {details.documentId}</p>}
          {details.occupation && <p>Ocupação · {details.occupation}</p>}
          {details.educationLevel && <p>Escolaridade · {details.educationLevel}</p>}
        </div>}
      </article>)}
      <Pagination {...members} load={load} />
    </>}
  </section>;
}

export function RegistrationPage({ csrfToken, onExit, onExpired, onDenied }: Props) {
  const [screen, setScreen] = useState<'search' | 'family' | 'person'>('search');
  const [family, setFamily] = useState<Family | null>(null);
  const [results, setResults] = useState<Page<Family> | null>(null);
  const [term, setTerm] = useState('');
  const [members, setMembers] = useState<Page<Member> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<{ message: string; birth?: string } | null>(null);
  const [details, setDetails] = useState<PersonDetails | null>(null);
  const pending = useRef<{ body: string; key: string } | null>(null);

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError('');
    setNotice(null);
    try {
      await action();
    } catch (failure) {
      if (failure instanceof RegistrationError && failure.status === 401) return onExpired();
      if (failure instanceof RegistrationError && failure.status === 403) return onDenied();
      setError(failure instanceof RegistrationError && failure.status < 500 ? failure.message
        : 'Não foi possível confirmar a operação. Tente novamente sem alterar os dados.');
    } finally {
      setBusy(false);
    }
  }

  function switchScreen(next: 'search' | 'family' | 'person') {
    pending.current = null;
    setDetails(null);
    setScreen(next);
    setResults(null);
    setError('');
    setNotice(null);
  }

  function search(query: string, page: number) {
    void run(async () => {
      setResults(await searchFamilies(query, page));
      setTerm(query);
    });
  }

  function selectFamily(selected: Family) {
    void run(async () => {
      const people = await listMembers(selected.id, 1);
      setFamily(selected);
      setMembers(people);
      switchScreen('person');
    });
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    const isFamily = screen === 'family';
    const body = JSON.stringify(isFamily ? { ...fields, locationType: fields.locationType || null }
      : { ...fields, familyId: family?.id });
    void run(async () => {
      if (pending.current?.body !== body) pending.current = { body, key: crypto.randomUUID() };
      const saved = await saveRegistration(isFamily ? 'families' : 'persons', body, pending.current.key, csrfToken);
      pending.current = null;
      if (saved.kind === 'family') {
        setFamily(saved.family);
        setMembers({ items: [], page: 1, totalPages: 0 });
        switchScreen('person');
        setNotice({ message: 'Família cadastrada.' });
      } else if (family) {
        form.reset();
        setNotice({ message: 'Cadastro de ' + saved.name + ' concluído.', birth: birthLabel(saved.birthDate) });
        setDetails(null);
        try {
          setMembers(await listMembers(family.id, 1));
        } catch (failure) {
          if (failure instanceof RegistrationError && [401, 403].includes(failure.status)) throw failure;
          setError('O cadastro foi salvo. Volte à consulta para atualizar a lista.');
        }
      }
    });
  }

  return <main className="registration" aria-busy={busy}>
    <header>
      <h1>Cadastro de famílias</h1>
      <button type="button" onClick={onExit} disabled={busy}>Área inicial</button>
    </header>
    <fieldset disabled={busy}>
      {screen === 'search' ? <section>
        <h2>Consultar família</h2>
        <form onSubmit={(event) => {
          event.preventDefault();
          search(String(new FormData(event.currentTarget).get('query')).trim(), 1);
        }}>
          <label>Número ou nome da família<input name="query" placeholder="FAM-000001" maxLength={150} /></label>
          <div className="registration-actions">
            <button type="submit">Buscar</button>
            <button type="button" onClick={() => switchScreen('family')}>Nova família</button>
          </div>
        </form>
        {results && <>
          {!results.items.length && <p>Nenhuma família encontrada.</p>}
          {results.items.map((row) => <button key={row.id} type="button" className="registration-result"
            onClick={() => selectFamily(row)}>{row.number} · {row.name ?? 'Sem nome informado'}</button>)}
          <Pagination {...results} load={(page) => search(term, page)} />
        </>}
      </section> : <>
        {screen === 'person' && family && <FamilyOverview family={family} members={members} details={details}
          showPerson={(id) => void run(async () => setDetails(await getPerson(id)))}
          load={(page) => void run(async () => setMembers(await listMembers(family.id, page)))} />}
        <section>
          <h2>{screen === 'family' ? 'Nova família' : 'Vincular pessoa'}</h2>
          <p>{screen === 'family' ? 'Todos os campos são opcionais. O número será gerado ao salvar.'
            : 'Informe nome, CPF próprio e início do vínculo. Deixe o nascimento em branco se desconhecido.'}</p>
          <form key={screen} onSubmit={save} autoComplete="off" noValidate>
            <div className="registration-fields">{screen === 'family' ? <FamilyFields /> : <PersonFields />}</div>
            <div className="registration-actions">
              <button type="submit">{screen === 'family' ? 'Salvar família' : 'Cadastrar pessoa'}</button>
              <button type="button" onClick={() => switchScreen('search')}>Voltar à consulta</button>
            </div>
          </form>
        </section>
      </>}
    </fieldset>
    {busy && <p role="status">Aguarde…</p>}
    {notice && <div role="status"><strong>{notice.message}</strong> {notice.birth && <span>{notice.birth}</span>}</div>}
    {error && <p role="alert">{error}</p>}
  </main>;
}
