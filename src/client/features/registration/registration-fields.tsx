import { useEffect, useRef } from 'react';
import {
  ADDRESS_MAX_LENGTH, NEIGHBORHOOD_MAX_LENGTH, PHONE_MAX_LENGTH, REGISTRATION_TEXT_LIMIT,
} from '../../../modules/registration/domain/registration-limits.ts';
import { isValidIsoCalendarDate } from '../../../modules/shared/identifier-and-date-validation.ts';

export interface FieldError {
  message: string;
  fields: readonly string[];
}

export function useFieldErrors(invalidFields: readonly string[] | undefined) {
  const fieldsetRef = useRef<HTMLFieldSetElement>(null);

  useEffect(() => {
    if (!invalidFields?.length) return;
    const controls = invalidFields.map((name) => fieldsetRef.current?.elements.namedItem(name))
      .filter((element): element is HTMLInputElement | HTMLSelectElement =>
        element instanceof HTMLInputElement || element instanceof HTMLSelectElement);
    for (const control of controls) {
      const details = control.closest('details');
      if (details) details.open = true;
      control.setAttribute('aria-invalid', 'true');
      control.setAttribute('aria-describedby', 'registration-error');
    }
    controls[0]?.focus();
    return () => {
      for (const control of controls) {
        control.removeAttribute('aria-invalid');
        control.removeAttribute('aria-describedby');
      }
    };
  }, [invalidFields]);

  return fieldsetRef;
}

export function localDate(date: string) {
  return date.split('-').reverse().join('/');
}

function formatDateEntry(value: string) {
  const date = value.trim().replace(/^(\d{2})(\d{2})(\d{4})$/, '$1/$2/$3');
  return isValidIsoCalendarDate(date) ? localDate(date) : date;
}

function DateField({ name, label }: { name: 'birthDate' | 'linkStartDate'; label: string }) {
  return <label>{label}<input name={name} inputMode="numeric" placeholder="dd/mm/aaaa"
    required={name === 'linkStartDate'}
    onBlur={(event) => { event.currentTarget.value = formatDateEntry(event.currentTarget.value); }} /></label>;
}

export function readRegistrationFields(form: HTMLFormElement) {
  const fields = Object.fromEntries(new FormData(form));
  for (const name of ['birthDate', 'linkStartDate']) {
    const input = form.elements.namedItem(name);
    if (!(input instanceof HTMLInputElement)) continue;
    input.value = formatDateEntry(input.value);
    const date = input.value.replace(/^(\d{2})\/(\d{2})\/(\d{4})$/, '$3-$2-$1');
    if (date && !isValidIsoCalendarDate(date)) {
      const message = name === 'birthDate'
        ? 'Informe o nascimento em dd/mm/aaaa ou deixe em branco se for desconhecido.'
        : 'Informe o início do vínculo em dd/mm/aaaa.';
      return { error: { fields: [name], message } };
    }
    fields[name] = date;
  }
  for (const input of form.querySelectorAll<HTMLInputElement>('input[data-limit]')) {
    const limit = Number(input.dataset.limit);
    if (input.value.trim().length <= limit) continue;
    const label = input.labels?.[0]?.textContent ?? 'Este campo';
    const message = label + ' aceita no máximo ' + limit + ' caracteres.';
    return { error: { fields: [input.name], message } };
  }
  return { fields };
}

export function FamilyFields() {
  return <>
    <label>Nome da família<input name="name" data-limit={REGISTRATION_TEXT_LIMIT} /></label>
    <label>Telefone<input name="phone" type="tel" data-limit={PHONE_MAX_LENGTH} /></label>
    <label>Endereço<input name="address" data-limit={ADDRESS_MAX_LENGTH} /></label>
    <label>Bairro<input name="neighborhood" data-limit={NEIGHBORHOOD_MAX_LENGTH} /></label>
    <label>CEP<input name="postalCode" inputMode="numeric" placeholder="00000-000" /></label>
    <label>Localização<select name="locationType" defaultValue="">
      <option value="">Não informada</option><option value="URBAN">Urbana</option><option value="RURAL">Rural</option>
    </select></label>
  </>;
}

export function PersonFields() {
  return <>
    <label>Nome completo<input name="name" data-limit={REGISTRATION_TEXT_LIMIT} required /></label>
    <label>CPF<input name="cpf" inputMode="numeric" placeholder="000.000.000-00" required /></label>
    <DateField name="linkStartDate" label="Início do vínculo" />
    <DateField name="birthDate" label="Nascimento (opcional)" />
    <details><summary>Dados complementares</summary>
      <p>Até {REGISTRATION_TEXT_LIMIT} caracteres por campo e {PHONE_MAX_LENGTH} para telefone.</p>
      <div className="registration-fields">
        <label>Parentesco<input name="kinship" data-limit={REGISTRATION_TEXT_LIMIT} /></label>
        <label>Telefone<input name="phone" type="tel" data-limit={PHONE_MAX_LENGTH} /></label>
        <label>Sexo<input name="sex" data-limit={REGISTRATION_TEXT_LIMIT} /></label>
        <label>RG<input name="documentId" data-limit={REGISTRATION_TEXT_LIMIT} /></label>
        <label>Ocupação<input name="occupation" data-limit={REGISTRATION_TEXT_LIMIT} /></label>
        <label>Escolaridade<input name="educationLevel" data-limit={REGISTRATION_TEXT_LIMIT} /></label>
      </div>
    </details>
  </>;
}
