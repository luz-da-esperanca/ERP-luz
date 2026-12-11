# Plano de Desenvolvimento Atualizado — ERP Social Luz da Esperança

**Data de atualização:** 10/12/2026  
**Versão:** 1.1 — Retomada alinhada ao cronograma revisado  
**Referência principal:** `docs/auditoria/Auditoria-Geral-ERP-Luz-da-Esperanca-2026-12-05.md` (branch `develop` auditado)  
**Cronograma de referência:** `CRONOGRAMA_DESENVOLVIMENTO_REVISADO.md` v1.5 — entrega em 29/01/2027.  
**Documentos complementares:** `PRD-ERP-Luz-da-Esperanca-v1.1.md` (18/09/2026 + revisão cadastral 21/10/2026), `ERS — ERP Social Luz da Esperança.md` v1.1 (21/10/2026), `Product-Backlog-ERP-Geral.md` v4.1 e `Sprint-Planning-ERP-Geral.md` v4.1 (21/10/2026), `pending-institutional-decisions.md` v1.0-rc.1  
**Responsável pelo plano:** Fabrício (coordenação técnica e execução da sua frente) e Gabriel (Biel) (líder, revisão e Product Owner)  
**Situação do documento:** Entrega do MVP completo em janeiro mantida; janelas e alocação de horas a validar. Esta atualização do plano não é uma nova auditoria nem altera os demais documentos do Dossiê.

---

## 1. Identificação e contextualização

| Campo | Descrição |
|---|---|
| **Projeto** | **ERP Social Luz da Esperança** — sistema monolito modular em TypeScript para substituir o sistema legado **Bússola Social** |
| **Objetivo do produto** | Reunir cadastro de famílias e pessoas, situação social, projetos/atividades, frequência, aptidão para entregas, atendimentos pontuais, estoque social e entregas, transferências do Bazar e histórico/relatórios, permitindo reconstruir a assistência a cada família com evidências verificáveis |
| **Fora de escopo (PRD §3.4)** | CRM financeiro, gestão financeira/comercial do Bazar (PDV/caixa/estoque comercial), Escola Espírita e prontuário clínico |
| **Stack canônica (AGENTS.md)** | TypeScript `strict: true` 6.0.3, Fastify 5.12.7, React 19.3.1, Vite 8.3.5, Prisma 7.10.1, PostgreSQL 17 (`postgres:17.10-alpine`), Vitest 5.0.5, Node `>=24.11.0 <25` |
| **Data da atualização** | **10/12/2026** — retomada após aproximadamente um mês de pausa |
| **Contexto da retomada** | A auditoria geral de **05/12/2026** consolidou o estágio real do projeto no branch `develop`. Este plano reorganiza a continuidade a partir desse estágio, sem repetir a auditoria e sem copiar automaticamente as datas do cronograma anterior (S1–S7 de 19/10 a 04/12/2026). A primeira sprint anterior não foi concluída. Na retomada a frente de Fabrício foi recomposta com Alan, Kauã e Gabriel (dev) ao lado de Fabrício; a frente de Gabriel (Biel) mantém Erick, Felipe e Paulo (Ruan e Samuel desligados do projeto em 11/12/2026). As janelas internas são estimativas, com entrega planejada em 29/01/2027 |
| **Workshop de retomada** | **12/12/2026** — alinhamento dos novatos como **QA e UI/UX** (2–4 h/sem), apresentação do sistema em estado navegável e distribuição das primeiras trilhas de verificação |

> A auditoria é a fonte primária deste plano. Informações complementares sobre requisitos, prioridades e responsabilidades foram extraídas do PRD, da ERS e do Backlog v4.1. Contradições são resolvidas pela informação mais recente e confiável, sem modificar os arquivos originais.

---

## 2. Situação atual do projeto

### 2.1 Resumo do estágio (auditoria 05/12/2026)

**Estágio classificado pela auditoria:** *intermediário — fundação + MVP parcial, longe de produto completo.* Fundação executável e auditada (clean-clone `Passed` em 23/10/2026 por dois verificadores independentes), dois domínios verticais completos e base transversal pronta. Faltam aproximadamente **45 cartões de negócio** para o ciclo completo de assistência. O diagnóstico aponta pendências de cobertura funcional e de aprovações institucionais.

Estado técnico verificado em S0 (10/12/2026): `prisma:generate` executado, `typecheck PASS`, `lint PASS (0 warnings)`, `build PASS` (Vite + `tsc -p tsconfig.server.json`), `npm test` 284/288 com 3 timeouts flakys por contenção de workers que passam isolados — compatível com o histórico de 166 unit + 24 integração `Passed` em 26/10. O dado de 284/288 e os três timeouts são resultados relatados; conferir os demais casos no relatório completo antes de considerar a suíte estável. O Docker Desktop estava indisponível localmente.

### 2.2 Funcionalidades já concluídas (confirmado em código + testes)

| Grupo | Entregas | Evidência |
|---|---|---|
| **Habilitadores C-01 (10 itens)** | Contratos de identificadores (`UUIDv7`/`application/problem+json` PT-BR/`traceId`), erros, API (`/api/v1`, `Idempotency-Key`, paginação), ownership, ambiente executável, Git Flow/migrations, 6 ADRs, `GLOSSARY.md` single-context (182 linhas), LAC Register. Publicados como `Review/Implementation candidate` | `docs/contracts/*` v1.0-rc.1, `docs/adr/0001..0006`, `shared-environment.md` clean-clone 23/10 |
| **C-02 Acesso (S1)** | Login individual com `scrypt N=16384 r=8 p=5` + salt 16B, anti-enumeração `401`, lockout `429 RATE_LIMITED` + `Retry-After`, sessão idle + revogação, CSRF `X-CSRF-Token` + `Origin==Host`, CRUD usuários com `ADMIN` sem privilégio implícito, `PF/PJ/COORDINATOR/STOCK_DISTRIBUTION/FREQUENCY` | `src/modules/access/*`, `test/modules/access/*`, `test/server/database.integration.test.ts` |
| **PB-12 Projetos/Institutos** | 6 institutos canônicos, projetos `name 3..150` + `description` + `startDate/endDate` + `status PLANNED/ACTIVE/CLOSED` + `instituteIds 0..N` opcional enquanto `LAC-04` pendente | `projects-service.ts` 510 linhas + testes HTTP/integração |
| **G-01 Catálogo 0.1.0** | Itens/categorias/unidades/tamanhos, `Quantity` `bigint` escalado `MAX_QUANTITY_DIGITS=38`/`MAX_UNIT_PRECISION=18`, `validateCategoryName`/`unit` | Merge `4b26ab5` em `develop` |
| **G-02 Origens** | `INDIVIDUAL_DONOR`/`COMPANY_DONOR`/`CAMPAIGN` + `UNKNOWN`/`BAZAR_TRANSFER` system-managed, sem CRM financeiro | Migration `20261025120000` + seeds + testes serviço/HTTP/integração |
| **TG-01-05 Interfaces estoque** | `catalog-page`, `origins-page`, `http-stock-api`, `operation-identity`, `stock.css` | Merge `e41c125` (PR #20), 6 arquivos de teste client |
| **Infra compartilhada** | `TransactionRunner<MutationContext>` (`client.$transaction` 10s/10s), Auditoria/Idempotência (`OperationConfirmation` PK `operationType+actorId+operationId`, `AuditEntryRecord`), `translatePersistenceError`, backup `pg_dump` custom format + `pg_restore`, `health`/`ready`, `config` | `src/modules/shared/*`, `src/server/*`, `docs/ops/backup.md` |

### 2.3 Funcionalidades em andamento

| Entrega | Situação | O que falta para concluir |
|---|---|---|
| **G-01 Catálogo 0.2.0 — Milestone 2 (B1)** | Implementação local concluída (Erick), evidência **166 unit + 24 integração `Passed` em 26/10**, **não publicada** — branch `feature/tg-01-02` `9ec9ee3` à frente de `develop e41c125` | Publicar PR, review Felipe, merge em `develop`. Inclui: codes `ITEM/CAT/UNIT/SIZE-000001` via sequences `BIGINT NO CYCLE`, imutabilidade via trigger `BEFORE UPDATE`, `409 CONFLICT` em exaustão |

### 2.4 Funcionalidades pendentes (sem código em `src/modules` ou `test/` — ausência verificada pela auditoria)

Aproximadamente **45 cartões** sem implementação, organizados por dependência:

- **F1 Núcleo cadastral (pré-requisito da integração dos fluxos com pessoas/famílias):** `PB-03` família nº único → `PB-04` pessoa/vínculo + cadastro mínimo **CPF obrigatório/válido/único** (`VAL-02`, `RF-CAD-02/11`) → `PB-05` busca preventiva → `PB-06` titular/vínculos históricos → `PB-07` numerações → `PB-08..11` ficha social (FIC) — condicionados a `LAC-02/05/08/12`
- **F2 Vida assistencial:** `PB-13` atividades periódicas/pontuais → `PB-14` participantes → `PB-15` chamada mobile-first idempotente (`Idempotency-Key`, abrir tela ≠ criar encontro) → `PB-17` correção/retroativo/cancelamento (`version` OCC, autor/motivo) → `PB-19/20` política/avaliação de aptidão parametrizada (`LAC-01`: sem default, `Pendente` nunca `Não apta` por falta de informação) → `PB-18` consulta frequência explicável + `PB-21/23` relatórios/histórico próprios
- **F3 Estoque & entrega:** `G-03` atendimento (pessoa/família, executor/operador) → `G-06` entrada/triagem (recebido/aceito/descartado) → `G-07` lotes/validade/saldo (vencido = físico mas indisponível) → `G-08` ajustes/inventário/saldo inicial → `G-10` preparação da entrega com avaliação de aptidão → **`G-11` entrega atômica** (`entrega+atendimento+lote` tudo-ou-nada, `Idempotency-Key` payload-bound, saldo nunca negativo sob concorrência) → `G-13` estorno → `G-14/15` relatórios/histórico ATD/ENT
- **Transversais pendentes:** `G-09` Bazar (`LAC-07`), `G-04/G-05` visita/correção (`LAC-13`), `C-04` integração aptidão↔entrega (validação real, não mock), `C-05/06` histórico/alcance consolidados, `C-07/08` mapeamento/importação Bússola (`LAC-11` sem export disponível), `C-09/10` operação/homologação
- **Reserva (desejáveis):** `F-R02..F-R06`, `G-R01..G-R04`, `C-R01..02` — sem compromisso automático no MVP

### 2.5 Principais limitações e pendências

| Tema | Situação | Impacto |
|---|---|---|
| **13 LACs `PENDING`** (`pending-institutional-decisions.md` v1.0-rc.1) | `LAC-01` aptidão, `LAC-02` núcleo/titular, `LAC-04` instituto-projeto, `LAC-07` Bazar, `LAC-11` export Bússola são os 5 críticos C-01; + `LAC-03/05/06/08/09/10/12/13` | Enquanto `PENDING`, vale `RES-06`: parametrizar sem default / `Pendente` / campo desabilitado. Bloqueiam ficha sensível, política real, Bazar automático e migração real. `VAL-02..12`/`OP-01..09` e CPF único **sempre valem**, não são dispensados por LAC |
| **C-01 sem aprovação formal** | 10 itens em `Review/Implementation candidate`, S1 23/10 vencido, `c-01-review-and-approval-evidence.md` com Fabricio + Gabriel `PENDING REVIEW` | Sem base normativa estável; risco de divergência interpretativa (ex.: ordem de auditoria já gerou ambiguidade) |
| **Governança S0** | `develop 8c0206f` (+1 commit `docs(audit)` sobre `e41c125`), `main` defasada `535f08a`, sem `CODEOWNERS`, sem branch protection verificada, sem `GitHub Project` 5 colunas + `Bloqueado (LAC)` | Necessário fechar antes de S1 para proteger `develop` e trilha `ft/*` de novatos |
| **Cobertura de negócio** | 39 arquivos/199 testes históricos, mas sem testes para `PB-03..23`/`G-03..15` (esperado, pois não implementados); sem E2E | Regressões de concorrência/rollback só em `test:integration` com DB isolado |
| **Migração Bússola real** | `C-07` amostra/formato/IDs estáveis/corte pendentes; `C-08` conferência depende de `LAC-11` | Nenhuma migração real pode ser declarada concluída por ensaio sintético; convivência/fallback precisam de decisão |

---

## 3. Objetivos e próximos passos

### 3.1 O que a equipe precisa alcançar

1. **Entregar o MVP completo da retomada em 29/01/2027:** cadastro e busca preventiva → atividade, participação e chamada → correções, frequência e aptidão → atendimento, entrada, triagem e saldo → preparação da entrega, baixa atômica e estorno. Incluir histórico, relatórios e ensaio de backup/restauração, com dados sintéticos em ambiente navegável. A data de 15/01 é um marco interno de integração.
2. **Organizar as frentes em paralelo:** a base cadastral habilita os fluxos com pessoas e famílias; estoque e preparação técnica da entrega podem avançar enquanto frequência e aptidão são implementadas. A sequência de aceite é PB-17 e PB-19 → PB-20 → G-10 → G-11 → G-13, com integração real entre módulos (C-04).
3. **Manter conformidade com LACs:** nenhum contrato/schema/código resolve silenciosamente decisão pendente; comportamento while-pending explícito e encaminhamento por escrito ao PO.
4. **Habilitar a trilha QA/UI dos novatos** a partir do workshop de 12/12, sem colocá-los no caminho crítico de código produtivo e sem acesso a dado real (`LAC-05/08`, LGPD).

### 3.2 Atividades a retomar

- Fechamento **S0** (governança + G-01 B1), **F1 Cadastro** (`PB-03/04/05` com CPF `VAL-02` concorrente `409`), **Atividades/Participantes**, **Frequência/Aptidão parametrizada** e **Estoque/Entrega atômicos**, conforme Backlog v4.1.
- **C-04 integração aptidão↔entrega**, **C-03 auditoria/idempotência** (já implementada, aplicar nos novos módulos) e **C-09 operação** (backup/restore ensaio).

### 3.3 Funcionalidades a desenvolver (ordem de implementação)

Cadastro e frequência definem os contratos de pessoa, presença e aptidão. Em paralelo, estoque avança de catálogo e origens para entrada, triagem, lotes e saldo. A entrega usa o atendimento e a avaliação oficial. Consultas e operação podem ser preparadas sobre os contratos e validadas com os registros integrados. Ficha sensível, Bazar automático e migração real sem fonte não entram no recorte de janeiro.

### 3.4 Atividades que exigem validação ou integração

| Atividade | Tipo de validação/integração | Critério |
|---|---|---|
| `PB-04/PB-05` CPF obrigatório | Desde o cadastro mínimo, normalizar para 11 dígitos, validar dígitos verificadores e aplicar unicidade do CPF normalizado no banco. CPF ausente ou inválido → `422`; CPF já cadastrado → `409`, inclusive com outra apresentação de máscara ou sob concorrência. Para novo vínculo, reutilizar o cadastro da pessoa conforme as regras aplicáveis. | `VAL-02`; a busca preventiva de PB-05 complementa a proteção já exigida em PB-04 |
| `PB-15` chamada mobile-first | `Idempotency-Key` obrigatório; abrir tela ≠ criar encontro; `findMany+count` paralelos; teste em viewport mobile | `OP-02`, `RNF-USA-01` |
| `PB-17` correção/cancelamento | OCC `version`/`If-Match`, autor/motivo/auditoria, cancelado ∉ denominador, retroativo preserva família na data do fato | `OP-03/04`, `RF-REL-01` |
| `PB-19/20` aptidão | Parametrização sem default; testes com regra **fictícia** rotulada; avaliação real só após `PB-17` | `LAC-01`, `RES-06` |
| `G-11` entrega atômica | `entrega+atendimento+lote+auditoria` na mesma `$transaction` (`maxWait:10s timeout:10s`), `Idempotency-Key` payload-bound, com saldo 5, repetir a mesma operação de 2 (mesma chave/conteúdo) deixa saldo 3 e uma entrega; duas operações distintas de 2 podem deixar saldo 1. Em disputa acima do saldo, rejeitar a operação sem saldo suficiente, sem registros parciais | `OP-01/02`, `RF-ENT-03/04/05` |
| `C-04` aptidão→entrega | G-10 usa a avaliação de PB-20 e preserva a evidência na entrega. Sem política aprovada, a avaliação é `Pendente`; concluir entrega nesse estado só se a exceção for permitida. Política fictícia pode exercitar os outros estados em testes rotulados. | `AC-02/03` |
| `G-14/C-06` relatórios | `saldo inicial + movimentos = saldo final` + detalhamento dos totais sem dupla contagem `Bazar` vs arrecadação | `RF-REL-03/05/06` |

### 3.5 Equipes, capacidade e responsabilidades

A alocação parte de **sete executores**: Fabrício, Alan, Kauã e Gabriel (dev) na frente de Fabrício; Erick, Felipe e Paulo na frente de Gabriel (Biel). Gabriel (Biel) (líder) permanece na revisão e não entra na capacidade de desenvolvimento. Ruan e Samuel desligados do projeto em 11/12/2026, sem alocação futura. A composição está definida; as horas disponíveis de cada pessoa ainda precisam ser estimadas.

| Pessoa | Alocação no cronograma |
|---|---|
| **Fabrício** | Coordenação técnica da sua frente. Implementa cadastro e busca (PB-03/04/05), conduz as regras de chamada, frequência e aptidão (PB-15/17/18/19/20) e valida o contrato de integração (C-04). |
| **Alan** | Ajustes/inventário/saldo inicial (G-08), relatórios/alcance (G-14/C-06) e apoio em mapeamento/importação Bússola (C-07/C-08) no recorte CAD/FRQ. |
| **Kauã** | Atividades/participantes (PB-13/14) e tratamento de exceções de aptidão (G-12), com apoio em consultas de frequência (PB-18). |
| **Gabriel (dev)** | Mapeamento da exportação Bússola (C-07) e importação com conferência (C-08) no recorte CAD/FRQ, com apoio em C-04 (lado frequência). |
| **Erick** | Publicação de B1 (G-01), atendimento (G-03), lotes/validade/saldo (G-07), preparação e confirmação da entrega (G-10/11) e estorno (G-13). |
| **Felipe** | Revisão de B1, apoio no atendimento, implementação da parte transacional e dos testes de concorrência/idempotência de G-11 com Erick, Bazar (G-09) e relatórios de estoque/entregas (G-14). |
| **Paulo** | Entrada/triagem (G-06), operação/backup/restauração (C-09), apoio a histórico/relatórios (G-15/C-05) e estorno (G-13). |
| **Gabriel (Biel) (líder)** | Revisão de PRs, decisões técnicas e evidências. Pode fazer revisão independente do trabalho de Fabrício, ou indicar outro revisor (Felipe/Kauã) que não tenha participado da mudança. |

**Apoio técnico previsto, sujeito à alocação de horas:** usar a equipe completa para absorver parcelas delimitadas, sem trocar as responsabilidades principais do estoque e da entrega. A proposta é Kauã assumir atividades/participantes (PB-13/14), com contrato definido junto com Fabrício, e Paulo apoiar interfaces de chamada/consultas. Gabriel (dev) e Alan cobrem C-07/C-08 no recorte de cadastro/frequência, enquanto Felipe/Erick cobrem ATD/EST/ENT. Em histórico e relatórios (PB-21/23, G-14/15 e C-05/06), Fabrício fornece o recorte cadastral e de frequência, Erick fornece os eventos de atendimento/entrega, e Alan, Felipe e Paulo integram e conferem os totais e as consultas. Até 18/12, ajustar essa divisão dentro dos sete executores conforme esforço real, protegendo as janelas críticas de frequência, transação de entrega e restauração.

QA/UI prepara roteiros, protótipos e evidências com dados sintéticos. Essas horas não entram na capacidade de desenvolvimento. O PO valida os marcos e encaminha as decisões institucionais. A execução da governança e do ambiente cabe a mantenedores designados. O recesso de 20/12 a 04/01 não entra na capacidade obrigatória.

**Teste de capacidade:** de 14/12 a 29/01, fora do recesso, há 24 dias de segunda a sexta, antes de feriados e ausências. Na hipótese de 6–8 h por semana por executor, são cerca de **29–38 h brutas de Fabrício**, **86–115 h da frente Fabricio (Alan+Kauã+Gabriel (dev))** e **86–115 h da frente Gabriel (Biel) (Erick+Felipe+Paulo)**, totalizando **203–268 h brutas nos sete executores**, antes de descontar integração, correções e revisões entre executores. Ruan e Samuel não entram no cálculo. Essas faixas são para planejamento. Até 18/12, estimar esforço por tarefa e confrontar com horas por pessoa; a disponibilidade da equipe inteira não elimina gargalos de dependência ou de especialidade.

---

## 4. Etapas de desenvolvimento

> S0–S6 identificam pacotes de trabalho que podem se sobrepor conforme as dependências. O calendário detalhado está no cronograma revisado. O recesso de 20/12 a 04/01 não fornece horas obrigatórias.

| Marco | Evidência esperada |
|---|---|
| **12/12** | Workshop sobre módulos já integrados; roteiro ou protótipo identificado quando o cadastro ainda não estiver disponível. |
| **18/12** | Conferir PB-03, fechar horas e responsáveis pelo apoio entre as frentes e reservar capacidade para integração, relatórios e operação. |
| **08/01** | Cadastro integrado (PB-03/04/05), avanço verificável do estoque e encaminhamento da regra para entrega quando a aptidão estiver pendente. |
| **15/01** | Marco interno: chamada e estoque verificáveis, com encaminhamento para fechar aptidão e entrega. |
| **22/01** | Versão candidata com ensaio ponta a ponta, histórico/relatórios e restauração. |
| **25–28/01** | Correções, regressão, revisão e ensaio final. |
| **29/01** | Entrega e demonstração do MVP completo. |

### Etapa S0 — Fechamento da retomada

| Campo | Conteúdo |
|---|---|
| **Objetivo** | Deixar `develop` verificável, protegido e pronto para S1; publicar débito não publicado |
| **Principais atividades** | `prisma:generate` + `typecheck/lint/build` já verificados em 10/12; criar `.env` local a partir de `.env.example` (já executado); criar `CODEOWNERS` (`/src/modules/** @Fabricio-Fontenele @Gabriel-afk-9`); configurar branch protection `develop/main` e `GitHub Project` 5 colunas + `Bloqueado (LAC)`; mantenedores executam a governança; Erick publica o PR de G-01 B1 (`feature/tg-01-02`, `9ec9ee3`) e Felipe revisa. Confirmar se B1 é pré-requisito do fluxo escolhido |
| **Entregáveis** | `develop` verificável, governança com responsáveis, e G-01 B1 encaminhado conforme dependência confirmada |
| **Critérios de conclusão** | `typecheck PASS`, `lint 0 warnings`, `build PASS`, `npm test` estável (30 suites), `docker compose` PG 17.10 `healthy` quando disponível, `git diff --check` limpo, PR B1 em review |

### Etapa S1 — F1 Núcleo cadastral (caminho crítico)

| Campo | Conteúdo |
|---|---|
| **Objetivo** | Viabilizar qualquer assistência subsequente: família e pessoa com identidade confiável |
| **Principais atividades** | `PB-03` família nº único (`RF-CAD-01`, `OP-01`); `PB-04` pessoa/vínculo + cadastro mínimo (`RF-CAD-02/03/11`, `VAL-02/03`, `VAL-01` nome, `OP-01` pessoa+vínculo atômicos, `VAL-04` períodos sem sobreposição); `PB-05` busca preventiva + rejeição CPF inválido/repetido sob concorrência (`RF-CAD-06`, `OP-01`); TDD `RED→GREEN→REFACTOR`, testes HTTP + integração com `isolated-database.ts` |
| **Entregáveis** | `POST /families`, `POST /people` (com `familyId`), `GET /families?search` mergeados em `develop` + `seed-synthetic.ts` 10 fam/30 pess com CPFs fake válidos |
| **Critérios de conclusão** | Sem CPF → `422`; CPF inválido/duplicado → `422/409` `application/problem+json` PT-BR + `traceId`; `Promise.all` com mesmo CPF → 1× `201` + 1× `409` sem duplicar pessoa/vínculo; homônimos com CPFs distintos → `201` ambos; `typecheck/lint/test/build PASS` |

### Etapa S1b — Workshop e aceleração até 12/12

| Campo | Conteúdo |
|---|---|
| **Objetivo** | Apresentar o estado real do sistema e distribuir atividades de QA/UI de acordo com os módulos disponíveis |
| **Principais atividades** | Deploy local/Vercel de staging com seed sintético; 3 logins de teste `COORDINATOR/STOCK_DISTRIBUTION/SOCIAL_ASSISTANCE` (sem `ADMIN`); tour guiado; distribuição de checklist QA `PB-03` + protótipo Figma `Família/Pessoa` |
| **Entregáveis** | Staging navegável + contas de teste + `ft/qa-pb-03-checklist.md` + `ft/ui-familia-critica.md` atribuídos |
| **Critérios de conclusão** | Participantes confirmados executam um roteiro sobre o que estiver integrado e registram resultados (com `traceId` se aplicável). Se cadastro ainda não estiver integrado, usar protótipo identificado; dados sintéticos apenas |

### Etapa S2 — F2 Frequência e aptidão (parte 1)

| Campo | Conteúdo |
|---|---|
| **Objetivo** | Registrar participação verificável e preparar a política de aptidão sem inventar regra |
| **Principais atividades** | `PB-13` atividades periódicas/pontuais (`RF-ATV-03..08`); `PB-14` participantes com períodos (`RF-ATV-07`); `PB-15` encontro + chamada atômica idempotente (`RF-FRQ-01/02`, `OP-01/02`); `PB-19` política versionada sem default (`RF-APT-02/03`); TDD com regra fictícia rotulada |
| **Entregáveis** | CRUD atividades/participantes + `POST /encounters` + `POST /encounters/:id/calls` com `Idempotency-Key` + política de aptidão versionada, com testes rotulados para regras fictícias |
| **Critérios de conclusão** | Re-call com mesma key → 1 encontro; `abrir tela ≠ criar encontro`; testes mobile-first e política sem valor padrão; o comportamento da avaliação é validado em PB-20 |

### Etapa S3 — F2 Frequência e aptidão (parte 2) + correção

| Campo | Conteúdo |
|---|---|
| **Objetivo** | Fechar frequência com correção auditada e avaliação rastreável; sem política aprovada, o estado é `Pendente` |
| **Principais atividades** | `PB-17` correção/retroativo/cancelamento (`RF-FRQ-04/07`, `OP-03/04`) — **deve ficar pronto antes de `PB-20`**; `PB-20` avaliação `Apta/Não apta/Pendente` com evidência; `PB-18` consulta frequência explicável (`RF-FRQ-06`, numerador/denominador, cancelados excluídos) |
| **Entregáveis** | `PATCH /calls` com `If-Match: version` + `DELETE /encounters/:id` (cancelamento lógico) + `GET /frequency` detalhado + consulta de aptidão por data conforme o contrato de PB-20 |
| **Critérios de conclusão** | `version` desatualizado → `409 CONFLICT`; cancelado ∉ denominador; `denominador 0` → `null` (não `0%/100%`); avaliação preserva política e evidências usadas; sem política ou evidência suficiente → `Pendente` |

### Etapa S4 — F3 Estoque & entrega (núcleo)

| Campo | Conteúdo |
|---|---|
| **Objetivo** | Controlar disponibilidade e registrar entregas com integridade sob concorrência |
| **Principais atividades** | `G-03` atendimento (`RF-ATD-01..05/08`); `G-06` entrada/triagem (`RF-EST-03/04`, `VAL-08` `recebido=aceito+descartado+pendente`); `G-07` lotes/validade/saldo (`RF-EST-05/09/10`, `G-01` precisão); `G-08` ajustes/inventário/saldo inicial (`RF-EST-06/07`, `RF-MIG-06`, `OP-03`); sempre com `TransactionRunner` + auditoria |
| **Entregáveis** | `POST /stock/entries` + `POST /stock/entries/:id/triage` + `GET /stock/lots` + `GET /stock/balance` + `POST /stock/adjustments` |
| **Critérios de conclusão** | Só `aceito` gera lote/saldo; vencido não disponível mas permanece físico; `count+findMany` best-effort documentado; saldo nunca negativo |

### Etapa S5 — F3 Entrega atômica + integração C-04 (coração do produto)

| Campo | Conteúdo |
|---|---|
| **Objetivo** | Confirmar entrega com baixa atômica e validar integração real com aptidão |
| **Principais atividades** | `G-10` preparação com avaliação oficial de PB-20; `G-11` confirmação atômica (`RF-ENT-03/04/05`, `OP-01/02/06`) e `G-12` exceções autorizadas (`RF-ENT-06`, `LAC-03`); `C-04` integração real verificada no ensaio de 22/01; `G-13` estorno (`RF-ENT-07`); ensaio de restauração `C-09` |
| **Entregáveis** | `POST /deliveries` com `Idempotency-Key` payload-bound + `POST /deliveries/:id/reversal` + evidência `C-04` assinada |
| **Critérios de conclusão** | Repetir a mesma operação de 2 com saldo 5 deixa saldo 3 e uma entrega; operações distintas baixam separadamente se houver saldo, sem permitir saldo negativo. Em `Pendente`, confirmar somente se a exceção estiver autorizada, com justificativa e autorizador conforme a regra. Estorno recompõe lote e preserva original |

### Etapa S6 — Consolidação, relatórios e migração conferida

| Campo | Conteúdo |
|---|---|
| **Objetivo** | Fechar histórico e relatórios e conferir migração disponível sem declarar migração fictícia |
| **Principais atividades** | `PB-21/23` + `G-14/15` + `C-05/06` histórico/alcance/relatórios (`RF-REL-01..08`); `C-07/08` conferência com fonte real quando `LAC-11` destravar (`RF-MIG-01..06`, `AC-12/13`); `C-09` ensaio operacional; homologação de produção (`C-10`) tem aceite próprio |
| **Entregáveis** | `GET /history`, `GET /reports/stock`, `GET /reports/deliveries`, relatório de conferência de importação (ou bloqueador explícito) |
| **Critérios de conclusão** | Totais explicáveis com detalhamento; mesma entrega não conta duas vezes; Bazar separado de arrecadação (`RF-BAZ-04`); `saldo inicial + movimentos = saldo final`; ensaio sintético não conclui `AC-12/13` |

---

## 5. Priorização

| Prioridade | Frente / cartões | Justificativa |
|---|---|---|
| **P0 — Primeiro** | **F1 `PB-03→PB-04→PB-05`** (+ `P-A4` correção `TS7006/TS18046`) | Sem família/pessoa/vínculo com CPF único confiável, nenhuma atividade, atendimento ou entrega tem a quem vincular. É o gargalo documentado no Backlog e na auditoria (`P-A1`). `P-C1` já destravado em S0 |
| **P1** | **F2 `PB-13→PB-14→PB-15→PB-17→PB-19/20→PB-18`** | Frequência é a única evidência aceita para aptidão (`RF-APT-05`). `PB-17` é hard dependency antes de `PB-20`; sem isso `G-11` não tem avaliação oficial |
| **P2** | **F3 `G-06→G-07→G-08` em paralelo; `G-10→G-11→G-13` com `G-03` e `C-04` real** | Entrega é o valor central para a família; `G-11` é o teste mais exigente de integridade (atomicidade + idempotência + concorrência). Depende de F2 real, não de mock |
| **P3** | **Consolidação `C-05/06`, `G-14/15`, `PB-21/23`** | Histórico e relatórios só fazem sentido sobre fatos já íntegros; total explicável é critério de aceite `AC-10/56` |
| **P4 — Condicionado** | **Migração `C-07/08` + `G-09` Bazar + `PB-08..11` FIC sensível** | Bloqueados por `LAC-02/04/05/06/07/08/11/13` e `LAC-11` sem export Bússola. Enquanto pendentes, manter `Pendente/bloqueado` explícito e dado sintético. Não são removidos silenciosamente; viram bloqueador documentado |
| **Reserva** | **F-R02..F-R06, G-R01..G-R04, C-R01..02, EVO-01..05** | Desejáveis do PRD; só após MVP e com decisão institucional |

A priorização preserva **Clean Architecture, TDD, `VAL`/`OP` e `RES-06`** como invariantes: validações técnicas nunca são dispensadas por LAC pendente.

---

## 6. Riscos e dependências

> Riscos já identificados na documentação; não são novos. Cada risco indica resposta proposta conforme PRD §8.2 e ERS §4.

| # | Risco / dependência | Origem | Consequência se não tratado | Resposta prevista neste plano |
|---|---|---|---|---|
| **R1** | Transformar hipótese em política (inventar frequência mínima, janela, % ou renovação por doação) | PRD `DEC-02`, ERS `LAC-01`, auditoria `P-A2` | Aptidão `Não apta` indevida, assistência negada por critério não aprovado | `LAC-01 → RES-06`: política parametrizada sem default; sem evidência conclusiva → `Pendente` (ERS `RN-18`, `AC-03/36`). Testes só com regra fictícia rotulada |
| **R2** | Cadastro incompleto/duplicado (CPF ausente/inválido/repetido, vínculos sobrepostos) | PRD `DEC-01`, ERS `LAC-02`, `VAL-02/03/04` | Históricos fragmentados, família errada beneficiada | `VAL-02` desde S1 + `409` race + `RF-CAD-06` busca preventiva; `ft/*` QA cobre duplicidade sintética |
| **R3** | Confundir saída do Bazar com nova arrecadação | PRD `DEC-07`, `RN-07/17` | Superestimar doações, duplicar itens | `G-09` com `RF-BAZ-03` referência única + `RF-BAZ-04` Bazar separado de doações externas; `G-14` confere |
| **R4** | Registro tardio de presença/entrega | ERS `RF-ACS-05` (data fato vs lançamento) | Aptidão/saldo desatualizados | Rotina de lançamento + `OP-04` data fato preservada; `G-11` revalida `version` antes de confirmar |
| **R5** | Acesso excessivo à ficha social | PRD `DEC-05/08`, ERS `LAC-05/08`, `RF-ACS-03` | Exposição de saúde/religião além da finalidade | Campos sensíveis desabilitados em UI/API/imports até `LAC-05+08` aprovados; matriz perfil/campo + LGPD só com dado sintético |
| **R6** | Perda de histórico na substituição do Bússola | PRD `DEC-11`, ERS `LAC-11`, auditoria `P-A2` | Acompanhamento interrompido | `C-07` mapeamento e `C-08` conferência quando houver fonte autorizada; estoque inicial do cenário da demo segue G-08; fonte ausente = bloqueador explícito, não migração fictícia |
| **R7** | Falta de sustentação após entrega | PRD `DEC-10`, ERS `LAC-10` | Dependência de pessoas sem disponibilidade | `C-09` backup/restore + manual operacional; `LAC-10` volumes/concorrência/hardware/SLA validados antes do piloto |
| **R8** | Crescimento de escopo (CRM, Bazar comercial, Escola, prontuário) | PRD §3.4, `AGENTS.md` Security | Atraso do ciclo assistencial | Tratar como mudança de escopo com justificativa de negócio; não implementar incidentalmente |
| **R9** | Capacidade vs prazo | Sprint-Planning §6, auditoria §8.2 | Atrasos em frequência e aptidão afetam a entrega integrada; dependências PB-17→PB-20→G-11 são gargalo | Sete executores (Fabrício+Alan+Kauã+Gabriel (dev) e Erick+Felipe+Paulo); Gabriel (Biel) revisa. Ruan/Samuel desligados. Fechar horas e apoio entre as frentes até 18/12; reordenar tarefas ou ajustar disponibilidade diante de atrasos, mantendo 29/01 |

**Dependências técnicas críticas:** revisar os contratos C-01 e reaproveitar C-02/C-03. Integrar cadastro PB-03/04/05; PB-13/14 habilitam PB-15, que habilita PB-17. PB-17 e PB-19 precedem o aceite de PB-20. Em paralelo, catálogo e origens habilitam G-06/07/08; confirmar se B1 é necessário. G-10 usa PB-20, e G-11 integra a preparação, o estoque e G-03 (via C-04); G-13 depende da entrega confirmada.

---

## 7. Resultado esperado

Ao concluir este plano, o projeto terá:

1. **Base operável:** governança e CI verificadas; PR de G-01 B1 tratado conforme a dependência do fluxo; trilha de QA/UI preparada com dados sintéticos.
2. **MVP completo entregue em 29/01/2027:** família → pessoa com CPF obrigatório, válido e único → atividade/participação/chamada → frequência e aptidão → atendimento/entrada/triagem/saldo → preparação, confirmação de entrega e estorno, conforme regras aplicáveis. O marco de 15/01 acompanha a integração; não encerra a entrega.
3. **Evidências de aceite:** ambiente navegável, histórico e relatórios com totais explicáveis, teste de repetição e concorrência, ensaio de restauração e registro dos testes efetivamente executados. C-07/08 só são aceitos com fonte autorizada e conferência; sem fonte, documentar o bloqueio e seu impacto.
4. **Decisões institucionais registradas:** cada lacuna tem responsável e tratamento. Confirmar até 08/01 o cenário autorizado de entrega caso a aptidão permaneça `Pendente`. Ausência de cenário permitido deve ser escalada ao PO antes do ensaio de 22/01.
5. **Continuidade:** piloto, homologação de produção (C-10) e migração real mantêm seus critérios próprios; a demonstração com dados sintéticos não os encerra.

*Fora do MVP permanecem, conforme PRD/ERS: Bazar automático, ficha sensível, migração real sem export, CRM/Escola/prontuário e desejáveis `F-R/G-R/C-R` — tratados como reserva, sem compromisso automático de prazo.*

---

## Apêndice — Referências e convenções

- **Auditoria 05/12/2026** — §2–§6: inventário técnico (15 models, 6 migrations, `compose.yaml` PG 17.10), §6.2 comandos `typecheck/lint/test`, §8 `P-C1..P-M5`, §9 ondas S1–S7.
- **PRD v1.1** — CAP-01..12, RN-01..17, AC-01..13, DEC-01..11, §3.4 fronteiras, §8 riscos.
- **ERS v1.1** — 101 RFs (90 Essenciais + 11 Desejáveis), `VAL-01..12`, `OP-01..09`, `LAC-01..13`, `AC-14..58`, Apêndice D divisão BC/FRQ/AD.
- **Backlog v4.1 / Sprint-Planning v4.1** — 57 cartões, 70 tarefas (56 execução + 14 revisão), divisão histórica entre as equipes de Fabrício e Gabriel. Para a retomada, prevalece a alocação da seção 3.5.
- **Contratos** — `common-identifiers/errors/api`, `ownership`, `shared-environment` (clean-clone 23/10), `git-flow-and-migrations`, `pending-institutional-decisions` (`RES-06`).
- **Cronograma revisado v1.5:** referência para janelas de trabalho, dependências, entregáveis e marcos de 08/01, 15/01, 22/01 e 29/01.

*Documento gerado sem nova auditoria, sem alteração de código e sem modificação dos documentos originais do Dossiê, conforme solicitado.*
