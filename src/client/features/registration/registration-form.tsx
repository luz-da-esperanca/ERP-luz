import { useRef, useState, type FormEvent } from 'react';
import { RegistrationError, saveRegistration, type Family, type SavedRegistration } from './registration-api.ts';
import { FamilyFields, PersonFields, registrationFieldError } from './registration-fields.tsx';

interface Props {
  family: Family | null;
  csrfToken: string | null;
  run: (action: () => Promise<void>) => Promise<void>;
  onSaved: (saved: SavedRegistration) => Promise<void>;
  onCancel: () => void;
  onInvalid: (message: string) => void;
}

export function RegistrationForm({ family, csrfToken, run, onSaved, onCancel, onInvalid }: Props) {
  const operationKey = useRef<string | null>(null);
  const [hasConflict, setHasConflict] = useState(false);

  function resetOperation() {
    operationKey.current = null;
    setHasConflict(false);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (hasConflict) return;
    const form = event.currentTarget;
    const fieldError = registrationFieldError(form);
    if (fieldError) return onInvalid(fieldError);
    void run(async () => {
      const fields = Object.fromEntries(new FormData(form));
      const body = JSON.stringify(family ? { ...fields, familyId: family.id }
        : { ...fields, locationType: fields.locationType || null });

      // Let the server compare normalized retries. Keep only the key in memory.
      operationKey.current ??= crypto.randomUUID();
      let saved: SavedRegistration;
      try {
        saved = await saveRegistration(family ? 'persons' : 'families', body, operationKey.current, csrfToken);
      } catch (failure) {
        if (!(failure instanceof RegistrationError) || failure.code !== 'IDEMPOTENCY_CONFLICT') throw failure;
        setHasConflict(true);
        return;
      }
      resetOperation();
      form.reset();
      await onSaved(saved);
    });
  }

  return <section>
    <h2>{family ? 'Vincular pessoa' : 'Nova família'}</h2>
    <p>{family ? 'Informe nome, CPF próprio e início do vínculo. Deixe o nascimento em branco se desconhecido.'
      : 'Todos os campos são opcionais. O número será gerado ao salvar.'}</p>
    <form onSubmit={save} autoComplete="off" noValidate>
      <div className="registration-fields">{family ? <PersonFields /> : <FamilyFields />}</div>
      <div className="registration-actions">
        <button type="submit" disabled={hasConflict}>{family ? 'Cadastrar pessoa' : 'Salvar família'}</button>
        <button type="button" onClick={onCancel}>Voltar à consulta</button>
      </div>
      {hasConflict && <div role="alert">
        <p>A operação anterior já foi confirmada com outros dados. Confira o cadastro antes de iniciar outro.</p>
        <button type="button" onClick={resetOperation}>Conferi os dados e quero iniciar outro cadastro</button>
      </div>}
    </form>
  </section>;
}
