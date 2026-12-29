import { PHONE_MAX_LENGTH, REGISTRATION_TEXT_LIMIT } from '../../../modules/registration/domain/registration-limits.ts';

export function registrationFieldError(form: HTMLFormElement): string | null {
  const birthDate = form.elements.namedItem('birthDate');
  if (birthDate instanceof HTMLInputElement && birthDate.validity.badInput) {
    birthDate.focus();
    return 'Complete a data de nascimento ou deixe o campo em branco se for desconhecida.';
  }
  for (const input of form.querySelectorAll<HTMLInputElement>('input[data-limit]')) {
    const limit = Number(input.dataset.limit);
    if (input.value.trim().length <= limit) continue;
    const details = input.closest('details');
    if (details) details.open = true;
    input.focus();
    return (input.labels?.[0]?.textContent ?? 'Este campo') + ' aceita no máximo ' + limit + ' caracteres.';
  }
  return null;
}

export function FamilyFields() {
  return <>
    <label>Nome da família<input name="name" maxLength={REGISTRATION_TEXT_LIMIT} /></label>
    <label>Telefone<input name="phone" type="tel" maxLength={PHONE_MAX_LENGTH} /></label>
    <label>Endereço<input name="address" maxLength={200} /></label>
    <label>Bairro<input name="neighborhood" maxLength={100} /></label>
    <label>CEP<input name="postalCode" inputMode="numeric" placeholder="00000-000" /></label>
    <label>Localização<select name="locationType" defaultValue="">
      <option value="">Não informada</option><option value="URBAN">Urbana</option><option value="RURAL">Rural</option>
    </select></label>
  </>;
}

export function PersonFields() {
  return <>
    <label>Nome completo<input name="name" maxLength={REGISTRATION_TEXT_LIMIT} required /></label>
    <label>CPF<input name="cpf" inputMode="numeric" placeholder="000.000.000-00" required /></label>
    <label>Início do vínculo<input name="linkStartDate" type="date" required /></label>
    <label>Nascimento (opcional)<input name="birthDate" type="date" /></label>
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
