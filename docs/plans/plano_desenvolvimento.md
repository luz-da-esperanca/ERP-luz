# January 2027 Development Plan — ERP Social Luz da Esperança

- **Date:** 2026-12-31
- **Version:** 2.1 — January assignments and review
- **Planning period:** 2027-01-01 to 2027-01-31, with execution from 2027-01-04 to 2027-01-29
- **Technical baseline:** `develop` at commit `c9f1a56`, with the full CI suite passing on that commit
- **Supersedes:** `PLANO_DESENVOLVIMENTO_ATUALIZADO.md` and `CRONOGRAMA_DESENVOLVIMENTO_REVISADO.md` (both dated 2026-12-10)
- **Principal references:** `docs/PRD-ERP-Luz-da-Esperanca-v1.1.md`, `docs/ERS — ERP Social Luz da Esperança.md`, `docs/team-docs/Product-Backlog-ERP-Geral.md`, `docs/team-docs/Sprint-Planning-ERP-Geral.md`, `docs/contracts/pending-institutional-decisions.md`
- **Leadership:** Fabricio (`@Fabricio-Fontenele`) and Gabriel (Biel, lead) (`@Gabriel-afk-9`), both implementing, reviewing, and coordinating
- **Document status:** Work plan for the January technical delivery; it does not replace institutional acceptance, production approval, or the canonical requirements documents
- **Português (Brasil)** — [Versão em português](./pt-br/plano-desenvolvimento.md)

---

## 1. Purpose and baseline

This plan replaces the December recovery plan with a one-month delivery window ending on 2027-01-29, with contingency through 2027-01-31. The target is an integrated, navigable MVP slice using synthetic data only, not a declaration that the complete ERP is finished.

The plan starts from the verified state on `develop`:

- Common contracts, executable monolith, shared environment, six ADRs, and the domain glossary are integrated.
- Access and sessions (C-02), audit and operation confirmations (C-03), registration (PB-03/PB-04), the catalog (G-01), and stock origins (G-02) are integrated.
- PB-12 provides the [institute and project API](../../src/modules/activities/http/projects-routes.ts). [Client navigation](../../src/client/navigation/routes.ts) has no project management screen. PB-13 must show how operators select an existing project.
- The first planning sprint/cycle (S1/Cycle 1) is technically closed, with its review evidence consolidated in `develop`.
- C-01 remains formally open through issue #11 and PR #28, pending Fabricio's review.
- The team still needs to integrate the remaining flows in section 4.

## 2. January objective

Deliver a technically coherent MVP flow over synthetic data:

**registration and search → social assessment record (permitted blocks) → activities and participation → attendance → frequency and eligibility → point-in-time services → stock → atomic delivery → reversal → consolidated history/reports → operational rehearsal and demonstration.**

The final demonstration is planned for **2027-01-29**. The result will be reported with the checks actually executed and the blockers still open.

This delivery does not authorize production use, decommissioning of Bússola Social, real personal data, or the resolution of pending institutional decisions.

## 3. Team and responsibilities

January has **six developers**. Fabricio works with Gabriel (dev). Gabriel (Biel) works with Erick, Felipe, and Paulo. Both leaders implement features, review PRs, and coordinate integration within the same weekly hours. This roster and the [January schedule](./cronograma_desenvolvimento.md) supersede the review-only leadership roles, assignments, and dates in the [earlier sprint plan](../team-docs/Sprint-Planning-ERP-Geral.md) and [backlog](../team-docs/Product-Backlog-ERP-Geral.md). Keep the backlog dependencies and acceptance criteria.

| Developer | January implementation | Planned reviews |
| --- | --- | --- |
| **Fabricio (lead)** | Mobile attendance (PB-15), corrections, frequency, policy, and eligibility (PB-17–PB-20) | PB-06, PB-13/PB-14, PB-16, C-05, C-07/C-08 |
| **Gabriel (Biel, lead)** | Activities and participation (PB-13/PB-14), attendance outside the roster (PB-16), eligibility and delivery integration (C-04), consolidated history (C-05) | PB-15, PB-17–PB-20, G-12 |
| **Gabriel (dev)** | Search and links (PB-05/PB-06), assessment details, versions and protection (PB-09–PB-11), eligibility listings (PB-21), history (PB-23), Bússola mapping and conditional import (C-07/C-08) | PB-07, G-04/G-05, G-15, C-04 |
| **Erick** | Household and economic data (PB-08), services (G-03), lots and balance (G-07), preparation and confirmation (G-10/G-11), reversal (G-13) | PB-05, PB-21, G-08/G-09, C-09 |
| **Felipe** | Personal sizes (PB-07), inventory and Bazar transfers (G-08/G-09), transactions and idempotency (G-11), stock and delivery reports (G-14), reach (C-06) | PB-08, PB-23, G-03, G-06/G-07, G-13 |
| **Paulo** | Visits and corrections (G-04/G-05), stock entry (G-06), delivery exceptions (G-12), history (G-15), operations (C-09) | PB-09–PB-11, G-10/G-11, G-14, C-06 |

Both leaders prepare C-10 evidence and coordinate integration. Felipe reviews the joint evidence package.

### Review rule

Fabricio implements PB-15 and Biel reviews it. Biel implements PB-16 and Fabricio reviews it. Keep their PRs separate. Assign an independent reviewer before implementation. If the reviewer contributes to the change, reassign review to another developer who did not participate. This also applies to joint work by both leaders, including C-04.

### Newcomer track

Carlos, Maira, Gessi, Andre, and Brenda are not yet developers. They participate in a supervised learning and QA/UI track:

- Domain and environment onboarding.
- Synthetic-data test scripts and exploratory testing.
- Form, accessibility, and mobile usability observations.
- Evidence collection and issue reporting.
- Support for user documentation and training material.

They are not assigned sole ownership of critical business rules, delivery transactions, authorization logic, migrations, or formal PR approvals.

## 4. Scope for January

### In scope — integrated technical MVP

| Stream | Cards |
| --- | --- |
| Registration and history | PB-05, PB-06, PB-07, PB-23 |
| Social assessment record | PB-08, PB-09, PB-10, PB-11, with sensitive fields disabled while pending |
| Activities, participation, and attendance | PB-13, PB-14, PB-15, PB-16, PB-17, PB-18 |
| Eligibility | PB-19, PB-20, PB-21 |
| Services, stock, and deliveries | G-03, G-04, G-05, G-06, G-07, G-08, G-09, G-10, G-11, G-12, G-13, G-14, G-15 |
| Cross-cutting integration | C-04, C-05, C-06, C-09, and C-10 preparation |
| Migration mapping | C-07, and C-08 only if an authorized source becomes available |

### Conditioned or explicitly deferred

- Health, religion, and other sensitive fields remain disabled until the applicable institutional decisions are approved.
- Real personal data remains prohibited until the corresponding institutional and LGPD decisions are approved.
- Bússola migration can only be reported as complete with a real source, stable identifiers, and reconciliation. Synthetic rehearsal never completes migration.
- F-R01 still requires scope reconciliation under RF-CAD-07. No automatic merge of people or families is planned.
- Reserve items (`F-R02..F-R06`, `G-R01..G-R04`, `C-R01/C-R02`) are outside the January commitment.
- Production rollout, Bússola decommissioning, and final institutional acceptance have their own flows.

### Out of scope

Financial donations/CRM, commercial Bazar sales and cash management, Escola Espírita, and clinical records remain outside the ERP, as defined in the PRD.

## 5. Critical path

Use the [schedule, section 9](./cronograma_desenvolvimento.md#9-dependency-gates) for prerequisites. Prepare interfaces and queries against agreed contracts, then verify them with the integrated modules and synthetic data.

- **Attendance.** PB-15 unlocks PB-16 and PB-17 in parallel. PB-17 feeds frequency (PB-18) and eligibility (PB-20).
- **Delivery.** Biel coordinates the [C-04 draft](../contracts/eligibility-and-delivery.md). Fabricio and Erick must record both sides of the agreement before integration. Validate it with PB-20, G-11, and G-12.
- **Reporting.** Rehearse confirmation and reversal early in week 3. G-13 feeds G-14 and G-15. Gabriel (dev) supplies PB-23 for Biel to combine with G-15 in C-05 before Felipe consolidates C-06.
- **Acceptance.** Both leaders prepare C-10 evidence. Full C-10 requires C-08 even if the synthetic demonstration proceeds with migration pending.

## 6. Engineering requirements

Every behavioral change follows the repository workflow:

1. Write the failing behavior test first.
2. Implement only what the test requires.
3. Refactor while preserving behavior.
4. Run the relevant unit, HTTP, and integration suites.
5. Keep Fastify handlers thin and business rules in the inner layers.
6. Version every schema change through Prisma migrations.
7. Keep authorization on the server for every protected operation, including searches, reports, and exports.
8. Use the existing transaction, audit, and operation-confirmation mechanisms for protected writes.
9. Never allow a negative stock balance, partial atomic operations, duplicate confirmations, or silent overwrites.
10. Use synthetic data only while institutional decisions remain pending.

## 7. Definition of done for each delivery

- Acceptance criteria for the affected cards are demonstrably met.
- Relevant unit and integration tests exist and pass.
- Typecheck, lint, and build pass.
- The PR targets `develop` through Git Flow.
- A reviewer who did not author the change approves it.
- Evidence links the implementation to the applicable RF/AC/VAL/OP requirements.
- No temporary code, secret, real personal data, or invented institutional policy remains.

## 8. Risks and responses

| Risk | Response |
| --- | --- |
| Work exceeds available hours | Check capacity per person on 2027-01-08. Rebalance work and record any unmet criteria without moving milestones or borrowing stabilization time |
| Leaders are overloaded by review plus implementation | Reserve explicit review windows and move non-critical work to other developers |
| Eligibility policy remains institutionally undefined | Keep the engine parameterized, use labeled synthetic policies in tests, and return `Pending` when policy or evidence is insufficient |
| Bússola source remains unavailable | Keep C-07/C-08 as documented blockers; never report a synthetic import as completed migration |
| Integration is left to the last week | The 2027-01-22 checkpoint requires a candidate version and an end-to-end rehearsal |
| Newcomer work disrupts the critical path | Keep their work supervised, non-blocking, and based on synthetic scenarios |
| Scope expands into CRM, Bazar commerce, school, or clinical records | Treat it as a change request outside the January commitment |

## 9. Reporting and change control

- Weekly checkpoints on 2027-01-08, 2027-01-15, and 2027-01-22.
- Freeze scope at the 2027-01-22 rehearsal. Reserve 2027-01-25 to 2027-01-29 for stabilization, documentation, rehearsal, and demonstration. Only from 2027-01-25 to 2027-01-27 may both leaders jointly approve a feature exception. Record its impact and tests. Independent PR approval still applies.
- Keep all dates fixed. If required checks fail, record a partial demonstration on 2027-01-29.
- Any blocker is recorded with owner and impact, never hidden as completed work.
- The schedule document defines the concrete windows and acceptance checkpoints for this plan.
