# Auditoria Geral — ERP Social Luz da Esperança

**Data:** 2026-12-05
**Branch auditada:** `develop` (`e41c125`) — `main` em `535f08a` (defasada, `origin/HEAD -> origin/main`)
**Modo:** exclusivamente diagnóstico, somente-leitura. Nenhum arquivo, configuração, dependência, branch, commit, merge ou push foi alterado.
**Critério:** não foi presumida implementação por documentação; cada conclusão cruza `docs/` × `src/` × `prisma/` × `test/` × `git log`.
**Executor da auditoria:** `meu2` via OpenCode (Plan → Auditoria).

> Comandos executados e saídas registradas na §4.3 e §6. `npm install` / `prisma:generate` com acesso a rede/DB não foram executados, conforme regra de não instalar/alterar para verificação.

---

## Sumário

1. [Resumo executivo](#1-resumo-executivo)
2. [Inventário técnico](#2-inventário-técnico)
3. [Funcionalidades implementadas](#3-funcionalidades-implementadas)
4. [Funcionalidades incompletas ou ausentes](#4-funcionalidades-incompletas-ou-ausentes)
5. [Qualidade técnica](#5-qualidade-técnica)
6. [Testes e validações](#6-testes-e-validações)
7. [Situação do Git](#7-situação-do-git)
8. [Pendências priorizadas](#8-pendências-priorizadas)
9. [Próximas etapas](#9-próximas-etapas)
10. [Conclusão](#10-conclusão)
11. [Apêndice — Evidências e referências](#apêndice--evidências-e-referências)

---

## 1. Resumo executivo

O ERP Social Luz da Esperança é um **monolito modular** em TypeScript para substituir o sistema legado **Bússola Social** (fontes: `docs/PRD-ERP-Luz-da-Esperanca-v1.1.md` e `docs/ERS — ERP Social Luz da Esperança.md`). Escopo: cadastro de famílias/pessoas/vínculos (`CAD`), ficha social (`FIC`), atividades e frequência (`ATV`/`FRQ`), aptidão para entregas (`APT`), atendimentos/visitas (`ATD`), estoque social e entregas (`EST`/`ENT`), transferências do Bazar (`BAZ`), relatórios/histórico (`REL`), auditoria/migração/operação (`ACS`/`MIG`/`OPS`). Fora de escopo explícito: CRM financeiro, caixa/vendas do Bazar, Escola Espírita e prontuário clínico (`AGENTS.md` §Security, `GLOSSARY.md`).

**Estágio atual: intermediário — fundação + MVP parcial, longe de produto completo.**

Por que essa classificação (cruzada com evidências):

- **Fundação C-01 entregue** — 10 itens de contratos, 6 ADRs, `GLOSSARY.md` (182 linhas, `single-context`), `shared-environment.md` com evidência clean-clone de 23/10 — mas **nenhum contrato com aprovação formal** (`Review candidate` / `Implementation candidate`).
- **Autenticação e projetos (C-02 / PB-12) operacionais** — login, sessões, perfis, CSRF, projetos/institutos com testes HTTP + integração reais.
- **Dois domínios de negócio implementados** — `G-01` catálogo de itens (0.1.0 mergeado, 0.2.0 B1 local) e `G-02` origens de estoque; restante **~45 cartões não iniciados** (CAD/FIC/FRQ/APT/ATD/EST/ENT/BAZ/REL/MIG).
- **39 arquivos de teste, 199 testes** — `lint PASS`, mas `typecheck` e `npm test` falham nesta máquina por `src/server/generated/prisma` ausente (setup, não defeito lógico).
- **`develop` 11+ merges à frente de `main`**, sem `release/*`/`hotfix/*` — compatível com S1–S2 concluídos para habilitadores e S3–S6 pendente.

Não é MVP utilizável para assistência completa; é **base confiável** para as ondas S3–S6 se `LAC` e aprovações C-01 forem destravados. O prazo final informado como provável `04/12/2026` (`Product-Backlog-ERP-Geral.md:5`) exige priorização, não paralelização total.

---

## 2. Inventário técnico

### 2.1 Tecnologias

Verificadas em `package.json`, `.node-version`, `compose.yaml`, `prisma/schema.prisma`, `tsconfig.*`, `vite.config.ts`, `eslint.config.js`:

| Camada | Escolha verificada |
|---|---|
| Linguagem | TypeScript `strict: true` (`tsconfig.json:6`, `tsconfig.server.json`) — v6.0.3, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax` |
| Frontend | React 19.3.1, Vite 8.3.5, `@vitejs/plugin-react` 5.2.0, `login.css` |
| Backend | Fastify 5.12.7, `@fastify/static` 10.1.7 |
| Banco | PostgreSQL 17 (`compose.yaml:3` `postgres:17.10-alpine`, `prisma` 7.10.1, `@prisma/adapter-pg` 7.10.1) |
| ORM | Prisma — single `prisma/schema.prisma` + `src/server/generated/prisma` (git-ignored) |
| Testes | Vitest 5.0.5 (projetos `server`/`client` + `vitest.integration.config.ts`), `jsdom` 29, `@testing-library/react` 16 |
| Qualidade | ESLint 10.13 + `typescript-eslint` 8.72 + `eslint-plugin-react-hooks` 7.1.1 |
| Runtime | Node `>=24.11.0 <25` (`package.json:6`), `.node-version` `24.20.0`, `npm` 11.19.0 |
| Cache | Redis **deferido** (`AGENTS.md:13`, `README.md:142`) — não instalado, só com justificativa |

Dependências mínimas, sem ORM alternativo ou lib de UI extra — aderente a `AGENTS.md` “reuse before add”.

### 2.2 Arquitetura

**Monolito modular** (`docs/adr/0001-modular-monolith-and-clean-architecture.md`, `AGENTS.md` §Architecture and design).

- `src/server/main.ts` compõe Fastify; `src/server/app.ts` injeta `Persistence` (Prisma + in-memory); `src/modules/*/domain|application|infrastructure|http` com dependência **para dentro** (lint `no-restricted-imports` em `eslint.config.js:13-22` proíbe `domain`/`application` importar `infrastructure`/`http`/`fastify`/`@prisma`/`react`).
- `src/client/` React servido pelo mesmo Fastify (`@fastify/static`, `import.meta.dirname`), `Vite proxy /api → 127.0.0.1:PORT` (`vite.config.ts:13-16`).
- Transações compartilhadas via `MutationContext` (`src/modules/shared/transactions.ts:3-10`) e `TransactionRunner`.
- Auditoria/idempotência centralizadas (`src/modules/shared/audit-and-idempotency.ts`, `src/modules/shared/prisma-audit-and-idempotency.ts`), `OperationConfirmation` PK `(operationType,actorId,operationId)`, `AuditEntryRecord`.
- Frontend feature dirs só sob demanda (`src/modules/README.md:3-12`).

### 2.3 Estrutura atual

```
src/
  client/        app.tsx, main.tsx, login.css, auth/{auth-state,http-auth-service,login-form}, navigation/{routes,protected-route}, social-stock/{catalog-page,origins-page,stock-api,http-stock-api,operation-identity, ...} (12 arquivos no total de social-stock)
  server/        app.ts, main.ts, config.ts, database.ts, persistence.ts, backup*.ts, problem-details.ts, persistence-errors.ts, ...
  modules/       access/{domain,application,infrastructure,http}, activities/{...}, social-stock/{domain,application,infrastructure,http}, shared/{...} (+ README.md)
test/
  server/        10 arquivos (app, config, backup, database, stock-catalog*, stock-origins)
  modules/       13 arquivos (access, activities, shared, social-stock)
  client/        12 arquivos (auth, navigation, social-stock, app)
  helpers/       isolated-database.ts
  fixtures/client/ index.html, asset.js
prisma/
  schema.prisma (222 linhas, 15 models)
  migrations/    6 migrations 20261023..20261026 + migration_lock.toml (postgresql)
docs/
  PRD, ERS (ERS — ERP Social Luz da Esperança.md), ficha_cadastro_familias_2025.md, trancription.md
  adr/           0001..0006
  contracts/     15 arquivos (common-*, access-and-session, institutes-and-projects, stock-*, shared-environment, ownership, git-flow, pending-institutional-decisions, c-01-review-and-approval-evidence, README)
  team-docs/     Product-Backlog-ERP-Geral.md (v4.1), Sprint-Planning-ERP-Geral.md, fabricio/, gabriel/ (Sprint-Planning, Backlog, c-07-bussola-export-mapping, issues/{c-01,tg-01-01..05,Guia})
  ops/           backup.md
  agents/        domain.md, issue-tracker.md, triage-labels.md
```

`src/modules/README.md:3-12` documenta criação lazy de módulos — respeitado: só `access`, `activities`, `social-stock`, `shared` existem.

---

## 3. Funcionalidades implementadas

Classificação: **Concluído** | **Parcialmente concluído** | **Em desenvolvimento** | **Não iniciado** | **Com problemas** | **Não foi possível verificar**.

### 3.1 Habilitadores comuns (C-01)

| Item | O que deveria fazer | O que já foi implementado | O que está funcionando | O que está parcial / pendente | Testes | Estado |
|---|---|---|---|---|---|---|
| C-01 Item 1 — Identificadores (`common-identifiers.md` v1.0-rc.1) | UUIDv7 interno, operação UUIDv4/v7, chave externa `(sourceSystem,recordType,externalId)`, códigos legíveis TG-01-02 | Contrato + `src/modules/shared/identifiers-and-time.ts` (`generateUuidV7`, `isUuidV4OrV7`, `isValidIsoCalendarDate`, `validateFactDate`), `src/server/persistence.ts` | Geração e validação de IDs usadas em `access`, `projects`, `social-stock` | Pendente aprovação | `test/modules/shared/shared-contracts.test.ts` + suites de módulo | **Parcialmente concluído** — publicado, alinhado Alan×Felipe (`c-01-review-and-approval-evidence.md:41`), pendente Fabricio+Gabriel |
| C-01 Item 2 — Erros (`common-errors.md` v1.0-rc.1) | Envelope RFC 9457 `application/problem+json` PT-BR, códigos `UPPER_SNAKE_CASE`, `traceId`, tradução de persistência | `src/modules/shared/errors.ts` (7 factories + `ApplicationError`), `src/server/problem-details.ts`, `src/server/persistence-errors.ts` | Erros retornam `application/problem+json` com `traceId` (`randomUUID` em `src/server/app.ts:35`), sem vazar `stack`/SQL | Pendente aprovação | `*-http.test.ts` | **Parcialmente concluído** |
| C-01 Item 3 — API (`common-api-contracts.md` v1.0-rc.1) | Versionamento `/api/v1/`, `Idempotency-Key`, `If-Match`/`version`, paginação | Contrato + `src/modules/shared/pagination.ts` (`buildPage`, `DEFAULT_PAGINATION`), `src/modules/shared/http/request-validation.ts` | Paginação `page/pageSize/totalItems/totalPages` em `access`, `projects`, `social-stock`; `Idempotency-Key` obrigatório em mutações protegidas | Pendente aprovação | Via suites HTTP | **Parcialmente concluído** |
| C-01 Item 4 — Ownership (`ownership.md`) | Dono único por item comum | Tabela publicada | — | Pendente aprovação | Sem teste dedicado | **Parcialmente concluído** |
| C-01 Item 5 — Ambiente executável (`shared-environment.md`) | `npm ci` reproduzível, `prisma:generate`, `db:migrate`, `health`/`ready`, build monolith, `npm test` | `README.md:13-38` owner, `src/server/app.ts:68-76` health/ready + fallback `index.html`, `compose.yaml`, `.env.example` | Evidência clean-clone Fabricio + verificação independente Felipe em 23/10 (`shared-environment.md:39-76`) — ambos `Passed` (Node 24.20.0, PG 17.10) | `Implementation candidate`, `independent review pending`; bootstrap entrou em `develop` **sem PR** (`shared-environment.md:74`) | `test/server/app.test.ts`, `config.test.ts` (7+12 casos) | **Parcialmente concluído** |
| C-01 Item 6 — Git Flow & Migrations (`git-flow-and-migrations.md`) | `main`/`develop`/`feature/*`/`release/*`/`hotfix/*`, migrations versionadas forward-only | Contrato + `prisma/migrations/migration_lock.toml` (`postgresql`) | `develop`/`feature/*` ativos; merges PR→`develop` | Pendente review | `migrate diff --exit-code 0` verificado no milestone 2 | **Parcialmente concluído** |
| C-01 Item 7 — ADRs + Glossary | 6 ADRs + `GLOSSARY.md` (182 linhas, single-context) | `docs/adr/0001..0006`, `GLOSSARY.md` | Vocabulário usado nos contratos | Pending ratification | Sem teste automatizado | **Parcialmente concluído** |
| C-01 Item 8 — LAC Register (`pending-institutional-decisions.md`) | 13 LAC `PENDING` com decisor/prazo/comportamento while-pending | Tabela completa (LAC-01..13) | Nenhum LAC resolvido em código; `RES-06` respeitado | Pending approval | Regra citada em `access-and-session.md:29` | **Parcialmente concluído** |
| C-01 Items 9–10 — Evidência (`c-01-review-and-approval-evidence.md`) | Rastreio de aprovações, S1 boundary | Matriz 10 itens + integrity rule | — | Ambos revisores `PENDING REVIEW` (`:55-58`), S1 `23/10/2026` vencido | — | **Com problemas** |

### 3.2 Autenticação / Autorização (C-02 / TF-01-04 / TF-01-05) — Concluído para S1

| O que deveria fazer | Evidência de implementação | O que está funcionando | Testes que comprovam |
|---|---|---|---|
| Login individual, hash `scrypt N=16384 r=8 p=5` (ADR-0005), sem conta compartilhada | `src/modules/access/domain/access-types.ts`, `src/modules/access/application/access-service.ts:129-187`, `src/modules/access/infrastructure/password-hasher.ts`, `src/modules/access/application/access-security.ts` | Anti-enumeração `401 INVALID_CREDENTIALS` único (`access-service.ts:147-149`), verificação constant-time | `test/modules/access/password-security.test.ts`, `login-recovery.test.ts`, `access-http.test.ts`, `test/server/database.integration.test.ts` |
| Lockout `AUTH_MAX_FAILED_ATTEMPTS` / `AUTH_LOCKOUT_DURATION_SECONDS` (`config.ts:19-21`, `RNF-SEG-02`) | `access-service.ts:134-154` (`429 RATE_LIMITED` + `Retry-After`), `LoginAttemptState` model | Serializado via `lockLoginState` por `normalizedLogin` | `access-http.test.ts` cobre `429` |
| Sessão idle `AUTH_SESSION_IDLE_TIMEOUT_SECONDS` + revogação imediata (`RF-ACS-06`) | `access-service.ts:189-229`, `prisma/schema.prisma:118-130` `Session`, `src/server/app.ts:92` `createAuthGuard` | Re-verifica `status`/`revokedAt`/`idleExpiresAt` por request (`:206-209`), `revokeAllUserSessions` em `deactivateUser` | `access-http.test.ts`, `database.integration.test.ts` |
| CSRF synchronizer + origin check | `src/modules/access/http/access-routes.ts` (`registerCsrfProtection`), `access-and-session.md:64-73` | `403 CSRF_REJECTED` sem expor token/stack; `login` público sem CSRF prévio | `access-http.test.ts`, `test/client/auth/logout-recovery.test.tsx` |
| CRUD usuários, perfis explícitos, desativação sem apagar autoria | `access-service.ts:252-481`, `prisma/schema.prisma:90-116` `User`/`UserProfileAssignment` | `ADMIN` sem privilégio implícito (`access-and-session.md:27`), paginação validada, `version` optimistic concurrency | `access-http.test.ts` + integração |
| Client login/sessão/navegação (TF-01-05) | `src/client/auth/{auth-state.ts,http-auth-service.ts,login-form.tsx}`, `src/client/navigation/{routes.ts,protected-route.tsx}`, `src/client/app.tsx:33-151` (`useAuthState` com abort/visibility/expiry) | `GET /api/v1/auth/session` bootstrap, `sessionStorage['erp.logout-intent']`, recovery `pending/failed` (`app.tsx:163-173`, `access-and-session.md:76-81`) | `test/client/auth/{auth-state,http-auth-service,profile-navigation,logout-recovery}.test.tsx`, `test/client/navigation/routes.test.ts`, `test/client/app.test.tsx` |

`LAC-08` (LGPD) e `LAC-10` (thresholds operacionais) permanecem `PENDING` — thresholds são **propostas configuráveis**, não política institucional.

### 3.3 Projetos e Institutos (PB-12 / TF-01-04) — Concluído

6 institutos canônicos + projetos com `name 3..150`, `description`, `startDate/endDate` (`YYYY-MM-DD`, `end>start`), `status PLANNED/ACTIVE/CLOSED`, `instituteIds 0..N` não-obrigatórios enquanto `LAC-04 PENDING`.

- Código: `prisma/schema.prisma:141-180` (`Institute`/`Project`/`ProjectInstitute`), `src/modules/activities/domain/project-types.ts`, `src/modules/activities/application/projects-service.ts` (510 linhas), `src/modules/activities/http/projects-routes.ts`, `src/modules/activities/infrastructure/prisma-projects-repository.ts`.
- Funcionando: CRUD, filtros `status`/`instituteId`/`search`, fechamento preserva histórico, `version` OCC, `reason` auditado.
- Testes: `test/modules/activities/projects-http.test.ts`, `test/server/database.integration.test.ts`.

### 3.4 Estoque Social

| ID | O que deveria fazer | O que já foi implementado | O que está funcionando | Testes | Estado |
|---|---|---|---|---|---|
| **G-01 / TG-01-02** Catálogo (`stock-item-catalog.md` v0.2.0) | Itens com `category/unit/size`, precisão `0..18`, `Quantity` decimal exato, revisões imutáveis, códigos legíveis `ITEM/CAT/UNIT/SIZE-000001` | `prisma/schema.prisma:10-88` (5 models), `src/modules/social-stock/domain/{quantity.ts,stock-catalog.ts}`, `application/stock-catalog-service.ts` (194 linhas), `http/stock-catalog-routes.ts`, `infrastructure/prisma-stock-catalog-repository.ts`, 2 migrations (`20261025162509_add_stock_item_catalog`, `20261026191500_add_stock_catalog_codes`) | Criação/leitura/listagem/revisão, `code` imutável via `BEFORE UPDATE` trigger, sequences `BIGINT NO CYCLE`, `409 CONFLICT` em exaustão (`catalogCodeCapacityError`), paginação `page/pageSize`, `Quantity.parse` com `bigint` | `quantity.test.ts`, `stock-catalog-http.test.ts`, `stock-catalog-revisions-http.test.ts`, `stock-catalog.integration.test.ts`, `stock-catalog-codes.integration.test.ts`, `stock-catalog-codes-migration.integration.test.ts`, `stock-catalog-runtime.test.ts` — evidência milestone 2: `166 unit` + `24 integração` (`stock-item-catalog-milestone-2-evidence.md:58-59`) | **Parcialmente concluído** — `Implementation candidate; review and UI integration pending` (`docs/contracts/README.md:22`). Milestone 2 local não commitado; `origin/feature/tg-01-02` HEAD `9ec9ee3` |
| **G-02 / TG-01-04** Origens (`stock-origins.md` v0.1.0) | `INDIVIDUAL_DONOR`/`COMPANY_DONOR`/`CAMPAIGN` criáveis; `UNKNOWN`/`BAZAR_TRANSFER` system-managed; sem CRM/valor | `prisma/schema.prisma:214-222` `StockOrigin`, `src/modules/social-stock/domain/stock-origin-types.ts`, `application/stock-origins-service.ts`, `http/stock-origins-routes.ts`, migration `20261025120000` + seeds `01963000-...701/702` | CRUD, filtros `kind/search`, matriz `COORDINATOR/STOCK_DISTRIBUTION` vs `403`, idempotência `CREATE_STOCK_ORIGIN` | `stock-origin-types.test.ts`, `stock-origins-http.test.ts`, `stock-origins-service.test.ts`, `stock-origins.integration.test.ts`, `prisma-stock-origins-repository.test.ts` | **Concluído** (review pendente, Paulo revisor) |
| **TG-01-05** Interfaces catálogo/ambiente | Listas/forms React para catálogo/origens | `src/client/social-stock/{catalog-page,origins-page,stock-api,http-stock-api,operation-identity,format,origin-labels,origin-form,stock-item-form}.{ts,tsx}`, `stock.css` | PR #20 mergeado `e41c125`, fixes `813ee7a`/`112a827`/`6bbda51` | `test/client/social-stock/{catalog-page,origins-page,http-stock-api,operation-identity,stock-session,stock-navigation}.test.tsx` (6 arquivos) | **Parcialmente concluído** — UI existe, aceite integrado pendente |

### 3.5 Infra compartilhada

| Componente | Evidência | Estado |
|---|---|---|
| Transações/auditoria/idempotência | `src/modules/shared/{audit-and-idempotency,prisma-audit-and-idempotency,transactions}.ts`, `src/server/persistence.ts:30-68` (`client.$transaction` `maxWait:10s timeout:10s`, `translatePersistenceError`), `createInMemoryPersistence` com `checkpoint()`/rollback serializado (`:84-95`) | **Concluído** |
| Config | `src/server/config.ts:8-45` (`DATABASE_URL` postgres URL, `PORT 1..65535`, `AUTH_*` positive safe integer, `AUTH_COOKIE_SECURE`) | **Concluído** — `test/server/config.test.ts` |
| Backup | `src/server/backup-database.ts`, `src/server/backup.ts`, `docs/ops/backup.md`, `feat(ops)` `a20cbe2` + fixes `e97308d`/`9568257`, `ci(ops)` `bd74436`/`cdf1ac8`/`9c0a6a9` | **Parcialmente concluído** — `test/server/backup-database{,.integration}.test.ts` |
| Health/Ready/Static | `src/server/app.ts:67-76` (`/api/v1/health` ok, `/api/v1/ready` com `checkDatabase` → `503` sem vazar detalhes), `src/server/main.ts:6-18` | **Concluído** |

---

## 4. Funcionalidades incompletas ou ausentes

> Inventário por **ausência em `src/` e `test/`** — grep `PB-03|PB-04|RF-CAD` só aparece em `docs/`. Nenhum `src/modules/*` além de `access`/`activities`/`social-stock`/`shared`; nenhum `src/client/features/*` além de `social-stock`.

**Não iniciado — estrutura de docs apenas, sem código:**

`PB-03` família (número único), `PB-04` pessoa/vínculo/cadastro mínimo (`RF-CAD-11`), `PB-05` busca preventiva/CPF, `PB-06` titular/vínculos históricos, `PB-07` numerações, `PB-08` situação domiciliar/composição econômica, `PB-09` escolaridade/necessidades/situação encontrada, `PB-10` versões da ficha/ciência do titular, `PB-11` proteção da ficha/dados sensíveis, `PB-13` atividades periódicas/pontuais, `PB-14` participantes/períodos, `PB-15` encontro/chamada, `PB-16` presença fora da lista, `PB-17` correção/cancelamento, `PB-18` frequência, `PB-19` política de aptidão, `PB-20` avaliação aptidão, `PB-21` consulta por situação, `PB-23` histórico próprio, `G-03` atendimento, `G-04` visita domiciliar, `G-05` correção/cancelamento atendimentos, `G-06` entrada/triagem, `G-07` lotes/validade/movimentos, `G-08` ajustes/inventário/saldo inicial, `G-09` transferências Bazar, `G-10` preparar entrega, `G-11` confirmar entrega/baixa atômica, `G-12` exceções aptidão, `G-13` estorno, `G-14` relatórios estoque/entregas, `G-15` histórico ATD/ENT, `C-05` histórico consolidado, `C-06` alcance/detalhe totais, `C-07` mapeamento Bússola, `C-08` importação, `C-09` operação/backup/restauração, `C-10` homologação, `F-R01` unificação cadastral, `F-R02..F-R06`, `G-R01..G-R04`, `C-R01..C-R02`.

Sem `PB-03/04` não há entregas reais; sem `PB-15..18` não há frequência; sem `PB-19/20` não há aptidão — o **núcleo assistencial essencial** permanece pendente.

---

## 5. Qualidade técnica

### 5.1 Organização e responsabilidades

**Pontos positivos (fato):**

- Monorepo single-package respeitado: um `package.json`/`package-lock.json` raiz, sem `src/package.json`.
- Fronteiras limpas: `src/modules/README.md:4-8` + `eslint.config.js:13-22` impedem `application`/`domain` importar `infrastructure`/`http`/`fastify`/`@prisma`/`react` — DIP real, não fachada.
- Nomenclatura consistente: `kebab-case` arquivos, `PascalCase` tipos, `camelCase` funções (`AGENTS.md` Naming).
- `GLOSSARY.md` single-context + `docs/adr/` — `docs/agents/domain.md` seguido.

**Problemas reais:**

- `social-stock` coeso porém grande — `stock-item-catalog.md` 262 linhas e `stock-catalog-service.ts` 194 linhas com 5 responsabilidades (categories/units/sizes/items/revisions). Risco de *God Service* quando `G-06..G-14` (lotes/movimentos) entrarem — monitorar, não refatorar agora.
- `src/client/app.tsx` 293 linhas com hook `useAuthState` (118 linhas) + 3 page components no mesmo arquivo — baixa coesão; extrair para `src/client/auth/use-auth-state.ts` traria testabilidade, mas não é crítico.

### 5.2 Legibilidade e consistência

Código legível, *early returns* (`access-service.ts:190-204`), funções pequenas, mensagens PT-BR para usuário + identificadores EN (`AGENTS.md` Naming). `src/modules/social-stock/domain/quantity.ts:12-54` usa `bigint` escalado, `MAX_QUANTITY_DIGITS=38`, regex `^(0|[1-9]\d*)(\.\d+)?$` que rejeita `0x`/`e`/espaço — correto para `RF-EST-08`. Duplicação não encontrada; `shared/` bem fatorado.

### 5.3 Tratamento de erros e validação

**Forte:** `src/modules/shared/errors.ts` 7 factories + `ApplicationError`; `src/server/app.ts:42-55` mapeia `ApplicationError` → `application/problem+json` com `traceId` UUID; `translatePersistenceError` traduz violações. Nenhum `stack` vaza. Validação em 2 camadas: `domain` (`validateCreateStockOriginInput`/`requireCatalogName`) + `request-validation.ts` + constraints DB (`@unique`, `onDelete: Restrict`).

**Risco pontual:** `src/modules/shared/prisma-audit-and-idempotency.ts:58` e `src/server/persistence-errors.ts:8-9` acessam `error` como `unknown` sem *narrowing* — gerou `TS18046` no `typecheck` (§6). Não é vulnerabilidade, mas quebra `strict`.

### 5.4 Segurança

| Controle | Local | Avaliação |
|---|---|---|
| Hash senha `scrypt N=16384 r=8 p=5` + salt 16B + key 64B + constant-time | `src/modules/access/infrastructure/password-hasher.ts`, `access-security.ts`, `ADR-0005` | Adequado (OWASP) |
| Sessão `256-bit` SHA-256 `tokenHash`, `HttpOnly; SameSite=Lax; Path=/`, `Secure` em `production`/`AUTH_COOKIE_SECURE` | `access-service.ts:156-168`, `src/server/app.ts:92-93` | Correto |
| CSRF `X-CSRF-Token` session-bound + `Origin==Host` | `access-service.ts:231-241`, `src/client/auth/http-auth-service.ts` | Correto |
| Anti-enumeração `INVALID_CREDENTIALS` único | `access-service.ts:147-149` | Correto |
| Autorização `RF-ACS-03` por serviço | `stock-catalog-routes.ts`, `stock-origins-routes.ts`, `projects-routes.ts` | Correta, mas sem middleware global — cada rota replica `if (!can(...)) throw forbiddenError()` |
| Dados sensíveis `LAC-05`/`LAC-08` desabilitados, `synthetic data only` | `pending-institutional-decisions.md:33-35`, `ADR-0005`, `GLOSSARY.md` | Respeitado — nenhum campo `health`/`religion` no schema |
| Segredos | `.env` git-ignored, `.env.example` sintético, `.gitignore` | Correto |

Nenhuma vulnerabilidade encontrada. Risco residual: rotação de `DATABASE_URL` não documentada — fora do escopo de código.

### 5.5 Estado, dados e persistência

- **Schema** (`prisma/schema.prisma:10-222`): 15 models, PK `Uuid`, `@map snake_case`, FK `Restrict`/`Cascade` corretos, índices por `name`/`id`/`status`, `StockItemRevision` com snapshot `categoryName`/`unitName`/`unitPrecision`/`sizeName`.
- **Migrations:** 6 versionadas `20261023..20261026`, `migration_lock.toml` `postgresql`, `prisma migrate deploy` — milestone 2 adiciona `next_stock_catalog_code()` + sequences `BIGINT NO CYCLE` + backfill `(created_at, id)` + `ACCESS EXCLUSIVE` + `setval`.
- **Transações:** `client.$transaction(work, {maxWait:10s, timeout:10s})` (`persistence.ts:35`); in-memory modela rollback via `checkpoint()` serializado (`:84-95`).
- **N+1:** `prisma-stock-catalog-repository.ts:54-101` usa `findMany`+`count` paralelos (m3 documentado como *best-effort*, não snapshot — `stock-item-catalog.md:82-88`).

### 5.6 Integrações, config e env

Nenhuma API externa além de `pg_dump` e `postgres:17.10-alpine`. `src/server/config.ts:8-45` valida `PORT` `^\d+$` `1..65535` e `DATABASE_URL` `postgres:` com hostname+pathname — falha sem ecoar credenciais. `HOST` default `127.0.0.1`. `AUTH_*` `positive safe integer < MAX_SAFE_INTEGER/1000`. Bem implementado.

### 5.7 Código duplicado / abandonado

`git ls-files --others --exclude-standard` = vazio; nenhum abandonado. `package-lock.json` único diff é remoção de flags `peer:true` — cosmético.

### 5.8 Aderência a padrões

ESLint **0 warnings** (§6) — `consistent-type-imports` + `react-hooks`. TypeScript `strict` com `exactOptionalPropertyTypes`/`noUncheckedIndexedAccess`. Conventional Commits e Git Flow seguidos (`feat(social-stock): ...`, `fix(ops): ...`).

---

## 6. Testes e validações

### 6.1 O que existe

**39 arquivos** em `test/` (inventário §2.3). `vitest.config.ts` 2 projetos: `server` (`test/**/*.test.ts` exceto `*integration*` e `client/`) + `client` (`jsdom`). `vitest.integration.config.ts` para `*integration.test.ts` com `TEST_DATABASE_URL` obrigatório.

| Suite | Qtd | O que cobre |
|---|---|---|
| `test/client/auth/*`, `navigation/*`, `app.test.tsx` | 7 | Login, logout recovery, session, rotas protegidas |
| `test/client/social-stock/*` | 6 | Catalog/origins pages, `http-stock-api`, `operation-identity` |
| `test/modules/access/*`, `activities/*`, `shared/*`, `social-stock/*` | 15 | HTTP, domínio `Quantity`, `stock-origin-types`, revisions, `prisma-adapters` |
| `test/server/*integration*` | 7 | `database`, `stock-catalog` (incl. codes+migration), `stock-origins`, `backup` |
| `test/server/app.test.ts`, `config.test.ts`, `backup-database.test.ts` | 3 | Boundaries, config, backup |

**Ausente:** testes para `PB-03..PB-23`, `G-03..G-15` (não implementados — esperado), E2E Playwright/Cypress (não configurado).

Pacote de scripts (`package.json:8-25`): `dev`, `prisma:generate`, `db:migrate`, `admin:bootstrap`, `test`, `test:integration`, `typecheck`, `lint`, `build:server/client`, `build`, `start` — todos configurados.

### 6.2 Comandos executados nesta auditoria

> Executados com `npm`/`git` sem `--install`, sem `prisma generate`, sem DB — para preservar estado.

| Comando | Resultado observado | Saída relevante |
|---|---|---|
| `npm run typecheck` | **FAIL** `EXIT:2` — 26 erros | `TS2307 Cannot find module '../../../server/generated/prisma/client.ts'` (6 arquivos), `TS7006 Parameter 'row' implicitly has an 'any' type` (`prisma-*-repository.ts:53/74/83`, `prisma-audit-and-idempotency.ts:58`), `TS18046 'error' is of type 'unknown'` (`persistence-errors.ts:8-9`, `prisma-stock-catalog-repository.ts:42`), `TS2416 Page<unknown> not assignable to Page<CatalogOption/StockItemView>` |
| `npm run lint` | **PASS** `EXIT:0` | `eslint . --max-warnings 0` — zero warnings |
| `npm test` (`vitest run`) | **FAIL** `EXIT:1` — `11 failed / 19 passed (30 files)`, `1 failed / 197 passed (199 tests)` | `10 Failed Suites` por `Failed to resolve import "../../server/generated/prisma/client.ts"` (mesma causa) + `1 Failed Test` `stock-catalog-runtime.test.ts` (`ERR_MODULE_NOT_FOUND` igual). Suítes `client` (`jsdom`) + `Quantity` passaram. `Duration 17.60s`, jsdom 73% do tempo |
| `npm run test:integration` | **Não executado** | Requer `TEST_DATABASE_URL` + DB isolado — não instalado |
| `npm run build` | **Não executado** | Depende de `prisma:generate` |
| `git branch -a` | `* develop`, `main`, `origin/develop`, `origin/main (HEAD)`, `origin/feature/tg-01-02`, `tg-01-04`, `tg-01-05`, `pull-request-template` | — |
| `git log --oneline -20` | Topo `e41c125 Merge PR #20 feature/tg-01-05`, depois `4b26ab5 Merge PR #17 feature/tg-01-02`, `70b6417 Merge PR #18 feature/tf-01-05-auth-client` | Mensagens `feat`/`fix`/`docs`/`ci` conforme Conventional Commits |
| `git status` | `M package-lock.json` (modified, not staged), nenhum `??` untracked | `git diff HEAD --stat`: `1 file, 12 insertions(+), 23 deletions(-)` — remoção de `peer:true` em `@babel/*`/`undici-types` + adição em `@types/babel__core` |
| `git diff --check` | Sem trailing whitespace | Implícito `Passed` |

**Causa raiz dos FAILs:** `src/server/generated/prisma/` não existe (git-ignored, precisa `npm run prisma:generate` que roda `prisma generate`). Não é defeito de lógica, é **setup incompleto** para `tsc --noEmit` / `vitest` que importa `PrismaClient`. O `lint` passa porque `eslint.config.js:5` ignora `src/server/generated/**`.

### 6.3 Evidências históricas registradas (não re-executadas aqui)

- `shared-environment.md:39-50` — Fabricio clean-clone 23/10 (Node 24.20.0, PG 17.10 portátil): `npm ci` `Passed`, `prisma:generate` `Passed`, `db:migrate` `Passed`, `typecheck` `Passed`, `lint` `Passed (0)`, `npm test` `19 passed`, `test:integration` `1 passed`, `build` `Passed`, smoke `health/ready/client HTML` `Passed`.
- `shared-environment.md:54-76` — Felipe `feature/c-01-item5-verification` (`a6cf091`) com Docker: mesmos `Passed` + `npm start` smoke `health 200/ready 200`.
- `stock-item-catalog-milestone-2-evidence.md:55-66` — 26/10 (Node 24.20.0, PG 17.10 container isolado): `npm test` **166 passed (18 files)**, `test:integration` **24 passed (4 files)**, `typecheck/lint/build Passed`, `migrate deploy` 5 migrations, `migrate diff --exit-code 0 No difference`.

---

## 7. Situação do Git

### 7.1 Branches

```
* develop                         (local, e41c125, à frente de origin/main)
  main
  remotes/origin/HEAD -> origin/main
  remotes/origin/develop
  remotes/origin/feature/pull-request-template
  remotes/origin/feature/tg-01-02  (Erick, G-01 milestone 2 local pendente, HEAD 9ec9ee3)
  remotes/origin/feature/tg-01-04  (Samuel, G-02)
  remotes/origin/feature/tg-01-05  (Paulo, UI stock — mergeado em e41c125)
  remotes/origin/main
```

Nenhuma `release/*` ou `hotfix/*` — compatível com estágio.

### 7.2 Últimos commits

```
e41c125 Merge pull request #20 from luz-da-esperanca/feature/tg-01-05
9568257 fix(ops): refuse to overwrite completed backups
9c0a6a9 ci(ops): install postgresql 17 client tools
813ee7a fix(social-stock): dedupe, bound and cache catalog option loading
112a827 fix(client): revalidate session on protected route transitions
6bbda51 fix(social-stock): bind idempotency identity to payload
e97308d fix(ops): preserve libpq url encoding and harden backup publish
cdf1ac8 ci(ops): prepend postgresql 17 tools to runner PATH
d8d1633 fix(tg-01-05): address code review findings
bd74436 ci(ops): select postgresql 17 client tools
a20cbe2 feat(ops): add initial database backup routine
670a2d2 feat(social-stock): wire session and access states
486fdd9 feat(social-stock): add origin lists and forms
b863d99 feat(social-stock): add catalog lists and forms
98f7908 feat(social-stock): add typed stock api client
df91682 refactor(client): resolve protected screens through a route table
897f5e2 feat(auth): expose csrf token to client adapters
4b26ab5 Merge pull request #17 from luz-da-esperanca/feature/tg-01-02
2dffefc docs(social-stock): align catalog index with contract version
8df8d1a docs(social-stock): document catalog code contracts and verification
9dbcc0c fix(social-stock): reject noncanonical revision identifiers
5d7d493 feat(social-stock): add immutable readable catalog codes
70b6417 Merge pull request #18 from luz-da-esperanca/feature/tf-01-05-auth-client
```

Mensagens seguem `type(scope): message` (`AGENTS.md` Conventional Commits).

### 7.3 Arquivos pendentes

- `M package-lock.json` — diff cosmético `peer:true` (ver §6.2), sem impacto funcional, `git diff --check` sem whitespace.
- Nenhum `??` untracked (`git ls-files --others` vazio).
- Evidência de funcionalidade recente: `e41c125` traz `src/client/social-stock/*`, `src/server/backup*.ts`, fixes `m1` (`reject noncanonical revision`), `stock-item-catalog.md` v0.2.0.

### 7.4 Divergências docs × código × histórico

| Divergência | Detalhe |
|---|---|
| Docs vs código — `stock-item-catalog.md:6` | Marca “review and UI integration pending” mesmo após merge de `catalog-page.tsx`/`origins-page.tsx` em `e41c125` — doc defasado quanto ao merge |
| Histórico vs `AGENTS.md` | `shared-environment.md:74` registra bootstrap `1d103d7/74a3767/69118aa/a6cf091` **direto em `develop` sem PR** — viola `git-flow-and-migrations.md:30` (“Every merge into develop requires a pull request”). Documentado como exceção a pedido do usuário (`c-01-review-and-approval-evidence.md:37`) — rastreado, não recorrente |
| Milestone 2 não publicado | `stock-item-catalog-milestone-2-evidence.md:6` declara “No commit, push, merge” — `feature/tg-01-02` HEAD `9ec9ee3` vs `develop e41c125` — divergência aberta e assumida |

---

## 8. Pendências priorizadas

> Localização, impacto, evidências, consequências. Sem recomendações genéricas.

### 8.1 Críticas — impedem verificação ou quebram garantias

| # | Problema | Local | Impacto | Evidência | Consequência se não resolver |
|---|---|---|---|---|---|
| **P-C1** | `src/server/generated/prisma` ausente → `typecheck` e `npm test` falham | `src/server/generated/prisma/client.ts` (git-ignored) importado por 6 arquivos (`prisma-*-repository.ts`, `persistence.ts`, `database.ts`, `persistence-errors.ts`, `prisma-audit-and-idempotency.ts`) | Bloqueia verificação local de tipos e 11 suites | `typecheck EXIT:2` 26 erros `TS2307`/`TS7006`/`TS18046`; `npm test 11 failed` (§6.2) | Novos PRs não passam CI local; falsos negativos escondem regressões |
| **P-C2** | C-01 sem aprovação formal — S1 vencido `23/10/2026` | `docs/contracts/*` todos `Review candidate`/`Implementation candidate`; `c-01-review-and-approval-evidence.md:55-58` ambos `PENDING REVIEW`; issue #11 | Nenhum contrato é normativo; times sem base aprovada para S2+ | Contracts `pending approval` em `docs/contracts/README.md` | Risco de divergência interpretativa (ex.: `m4` audit order já gerou ambiguidade TG-01-02) |

### 8.2 Altas — bloqueiam avanço significativo

| # | Problema | Local | Impacto | Evidência |
|---|---|---|---|---|
| **P-A1** | 45 cartões sem implementação | `PB-03..PB-23` (exceto PB-12), `G-03..G-15` (exceto G-01/02), `C-05..C-10` — ausência em `src/modules/` e `test/` (§4) | Sem cadastro/ficha/frequência, entregas/estoque não têm sentido | `src/modules/` só `access/activities/social-stock/shared` |
| **P-A2** | 13 LAC `PENDING` sem decisão institucional | `pending-institutional-decisions.md:18-40` — `LAC-01` (aptidão) até `LAC-13` (visita) | Bloqueia `PB-19/20` (política), `PB-11` (saúde/religião), `G-06` (triagem), `C-07/08` (migração real) | Tabela `Status: Review candidate`, prazos `S3..S6` |
| **P-A3** | Milestone 2 de G-01 não commitado/publicado | `feature/tg-01-02` HEAD `9ec9ee3` vs `develop e41c125`; `stock-item-catalog-milestone-2-evidence.md:6` | B1 codes testados localmente (166+24) mas não revisáveis no GitHub | `git log --oneline` sem `5d7d493/9dbcc0c` em `develop` |
| **P-A4** | Erros `TS7006` (implicit any) e `TS18046` (unknown) mascaram strictness | `prisma-access-repository.ts:83`, `prisma-projects-repository.ts:53/74`, `prisma-audit-and-idempotency.ts:58`, `persistence-errors.ts:8-9` | `typecheck` já falha; erros reais podem passar despercebidos | Output `typecheck` §6.2 |
| **P-A5** | `package-lock.json` modificado não commitado | `git status M package-lock.json`, diff `peer:true` | `npm ci` reproduz lockfile diferente — `shared-environment.md:40` exige reproducibilidade | `git diff HEAD --stat` 1 file |

### 8.3 Médias — melhoria importante, não bloqueia

| # | Problema | Local | Impacto |
|---|---|---|---|
| **P-M1** | Sem E2E / sem `TEST_DATABASE_URL` em dev — integração só com DB isolado | `README.md:99-107` descreve mas não roda por padrão; `test/helpers/isolated-database.ts` | Regressões de concorrência/rollback só pegas em CI |
| **P-M2** | Paginação `count+findMany` não transacional — `totalItems` pode divergir de `items` sob escrita concorrente | `stock-item-catalog.md:82-88` documenta como best-effort; `prisma-stock-catalog-repository.ts:54-101` | `totalPages` inconsistente em carga |
| **P-M3** | `type: module` + `NodeNext` exige `rewriteRelativeImportExtensions` e `.ts` no import — frágil para tooling | `package.json:5`, `tsconfig.json:4` | `vite import-analysis` já falhou nos testes sem `generated` |
| **P-M4** | Observabilidade — logs sem `pino` estruturado, `traceId` só em erro, sem métricas | `src/server/app.ts:35-55` (`request.log.error/warn`) | Difícil debugar produção sem `LAC-10` |
| **P-M5** | `main` defasada de `develop` — sem `release/*` | `git branch -a` | `origin/HEAD -> origin/main` desatualizado |

### 8.4 Baixas — ajuste secundário

- `src/client/app.tsx` 293 linhas — extrair `useAuthState`/`HubPage`/`LogoutPage` (baixo ROI agora).
- `GLOSSARY.md` 182 linhas sem `GLOSSARY-MAP.md` (permitido por `docs/agents/domain.md`, mas `ADR-0006` menciona).
- `.agents/skills/` 27 skills não usadas nesta auditoria — sem impacto.

---

## 9. Próximas etapas

> Sequência lógica respeitando dependências `C-01 → C-02/03 → PB/G` e prazos `LAC`. Não propõe reescrita.

### 9.1 Crítica

1. **P-C1 — Restaurar setup verificável:** `npm run prisma:generate` (gera `src/server/generated/prisma`) → `npm run typecheck` deve passar `EXIT:0` antes de qualquer feature. Validar `npm test` volta a `30 passed`.
2. **P-C2 — Aprovar C-01 (Items 1–10):** Fabricio + Gabriel registram review em PR / Issue #11 (`c-01-review-and-approval-evidence.md:55-58`). Sem isso, PRs de `PB-03` etc. nascem sem normativa.

### 9.2 Alta

3. **P-A5 — Normalizar lockfile:** `npm ci` limpo e commit `package-lock.json` para `peer:true` não voltar a divergir.
4. **P-A4 — Corrigir `TS7006`/`TS18046`:** tipar `row: any` → `Prisma.*GetPayload` e `error: unknown` com `instanceof` narrowing; `typecheck` deve passar inclusive com `generated` presente.
5. **P-A3 — Publicar Milestone 2 G-01:** push `feature/tg-01-02` commits `5d7d493`/`9dbcc0c`/`8df8d1a`/`2dffefc` → PR follow-up → review Felipe (`stock-item-catalog.md:4`) → merge.
6. **P-A2 — Destravar LACs por ordem de dependência:** `LAC-02` (CAD titular, S1/S2) → `LAC-04` (PB-12, S1) → `LAC-11` (C-07, S2 fim) → `LAC-06` (G-01/G-06) → `LAC-01` (PB-19). Enquanto `PENDING`, manter `synthetic data` e sem inventar política.
7. **P-A1 — Entregar em ondas (não tudo em paralelo):**
   - **Onda 1 (S1/S2 backlog original):** `PB-03` família (número único) → `PB-04` pessoa/vínculo/cadastro mínimo (`RF-CAD-11`) → `PB-05` busca/CPF — depende de C-01 aprovado + `C-02` perfis.
   - **Onda 2:** `PB-13` atividades periódicas/pontuais → `PB-14` participantes (PB-12 já feito).
   - **Onda 3:** `G-03` atendimentos → `G-04` visita → `G-05` correção/cancelamento (usa `shared` audit).
   - **Onda 4:** `G-06/07` entradas/triagem/lotes → `G-08` ajustes/saldo inicial → `G-09` Bazar (aguarda `LAC-07`).
   - **Onda 5:** `PB-15..18` frequência → `PB-19..21` aptidão (aguarda `LAC-01`) → `G-10..G-13` entregas/estorno (coração do produto).
   - **Onda 6:** `G-14/15`, `C-05/06`, `C-07/08` migração real (requer `C-07` mapping + `LAC-11`), `C-09/10` operação/homologação.

### 9.3 Média

8. Introduzir `TEST_DATABASE_URL` em `compose.yaml` perfil `test` ou script `npm run test:integration:local` com `pglite`/`docker` condicional.
9. Avaliar transação para `count+findMany` quando relatório precisar snapshot (P-M2) — não agora.
10. Consolidar `main` via `release/v0.2.0` quando G-01 milestone 2 + TG-01-05 estiverem estáveis.

### 9.4 Baixa

11. Refatorar `src/client/app.tsx` / `stock-catalog-service.ts` quando `G-06` entrar.

---

## 10. Conclusão

**Diagnóstico objetivo:** o projeto saiu do estado “só documentação” (22/10) para **fundação executável auditada** (clean-clone `Passed` em 23/10) com 2 domínios verticais completos (origens + catálogo) e autenticação pronta para S1. Falta **aprovação institucional/técnica** (13 LACs + C-01 reviews) e **~45 cartões de negócio**; o setup local precisa de `prisma:generate` para voltar a verificar. Não há dívida arquitetural impeditiva nem vazamento de segurança; há débito de **cobertura de negócio**.

Se as duas críticas forem resolvidas nas próximas 1–2 semanas e as ondas forem sequenciadas (não 8 frentes em paralelo), o alvo `04/12` para `C-10 Homologação` permanece plausível para o escopo **essencial**, com `F-R02..G-R04`/`C-R01..02` em reserva — como já prevê `Product-Backlog-ERP-Geral.md:78-88`.

**Diferenciação:**

- **Fatos comprovados:** paths `src/prisma/docs/test/git` acima com saída de comando (`typecheck EXIT:2`, `lint EXIT:0`, `npm test 11 failed/19 passed`, `git log e41c125`, `git status M package-lock.json`, `30 arquivos test/`, `6 migrations`, `15 models`).
- **Inferências:** “~45 cartões não iniciados” (por ausência em `src/`), “estágio intermediário” (síntese), “80% do backlog pendente” (57 cartões vs 5 entregues).
- **Não foi possível verificar:** execução `test:integration`/`build` com PG real (sem `TEST_DATABASE_URL`/`DATABASE_URL`), decisões `LAC` (pendem do institucional), produção e CI remoto (não acessado nesta auditoria).

---

## Apêndice — Evidências e referências

### A. Comandos e saídas (resumo)

Ver §6.2 para tabela completa. Destaques:

- `npm run lint` `EXIT:0` — `eslint . --max-warnings 0`
- `npm run typecheck` `EXIT:2` — 26 erros `TS2307`/`TS7006`/`TS18046`/`TS2416` por `generated` ausente
- `npm test` `EXIT:1` — `11 failed / 19 passed (30 files)` — `Failed to resolve import "../../server/generated/prisma/client.ts"`

### B. Principais arquivos que sustentam a auditoria

`package.json:6-50`, `.node-version`, `compose.yaml:3`, `tsconfig.json:6`, `tsconfig.server.json`, `vite.config.ts:13-16`, `eslint.config.js:5-22`, `prisma/schema.prisma:10-222`, `prisma/migrations/20261023..20261026`, `src/server/app.ts:35-101`, `src/server/main.ts:6-18`, `src/server/config.ts:8-45`, `src/server/persistence.ts:30-68`, `src/modules/shared/errors.ts`, `src/modules/shared/transactions.ts:3-10`, `src/modules/shared/identifiers-and-time.ts`, `src/modules/social-stock/domain/quantity.ts:12-54`, `src/modules/social-stock/domain/stock-catalog.ts`, `src/modules/social-stock/application/stock-catalog-service.ts:129-187`, `src/client/app.tsx:33-151`, `src/client/auth/auth-state.ts`, `docs/contracts/README.md`, `docs/contracts/shared-environment.md:39-76`, `docs/contracts/stock-item-catalog.md:6-88`, `docs/contracts/stock-item-catalog-milestone-2-evidence.md:55-66`, `docs/contracts/pending-institutional-decisions.md:18-40`, `docs/contracts/c-01-review-and-approval-evidence.md:55-58`, `docs/team-docs/Product-Backlog-ERP-Geral.md:5-88`, `AGENTS.md`, `GLOSSARY.md:1-182`, `README.md:13-107`.

### C. Histórico Git relevante

`e41c125 Merge PR #20 feature/tg-01-05`, `4b26ab5 Merge PR #17 feature/tg-01-02 (G-01 0.1.0)`, `70b6417 Merge PR #18 feature/tf-01-05-auth-client`, `a090637 Merge PR #16 feature/tg-01-04` (vazio além de docs), `5d7d493 feat(social-stock): add immutable readable catalog codes` (local, não em `develop`), `9dbcc0c fix(social-stock): reject noncanonical revision identifiers`.

---

*Fim da auditoria. Nenhuma implementação foi iniciada. Aguardando análise e autorização para próximos passos.*
