export function FamilyFields() {
  return <>
    <label>Nome da família<input name="name" maxLength={150} /></label>
    <label>Telefone<input name="phone" type="tel" maxLength={20} /></label>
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
    <label>Nome completo<input name="name" maxLength={150} required /></label>
    <label>CPF<input name="cpf" inputMode="numeric" placeholder="000.000.000-00" required /></label>
    <label>Início do vínculo<input name="linkStartDate" type="date" required /></label>
    <label>Nascimento (opcional)<input name="birthDate" type="date" /></label>
    <details><summary>Dados complementares</summary>
      <div className="registration-fields">
        <label>Parentesco<input name="kinship" /></label>
        <label>Telefone<input name="phone" type="tel" /></label>
        <label>Sexo<input name="sex" /></label>
        <label>RG<input name="documentId" /></label>
        <label>Ocupação<input name="occupation" /></label>
        <label>Escolaridade<input name="educationLevel" /></label>
      </div>
    </details>
  </>;
}
