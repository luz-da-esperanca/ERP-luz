# January 2027 Development Plan — ERP Social Luz da Esperança

- **Date:** 2026-12-31
- **Version:** 2.0 — one-month rebaseline
- **Planning period:** 2027-01-01 to 2027-01-31, with execution from 2027-01-04 to 2027-01-29
- **Technical baseline:** `develop` at commit `c9f1a56`, with the full CI suite passing on that commit
- **Supersedes:** `PLANO_DESENVOLVIMENTO_ATUALIZADO.md` and `CRONOGRAMA_DESENVOLVIMENTO_REVISADO.md` (both dated 2026-12-10)
- **Principal references:** `docs/PRD-ERP-Luz-da-Esperanca-v1.1.md`, `docs/ERS — ERP Social Luz da Esperança.md`, `docs/team-docs/Product-Backlog-ERP-Geral.md`, `docs/team-docs/Sprint-Planning-ERP-Geral.md`, `docs/contracts/pending-institutional-decisions.md`
- **Leadership:** Fabricio (`@Fabricio-Fontenele`) and Gabriel (Biel, lead) (`@Gabriel-afk-9`), both leading and developing
- **Document status:** Work plan for the January technical delivery; it does not replace institutional acceptance, production approval, or the canonical requirements documents

---

## 1. Purpose and baseline

This plan replaces the December recovery plan with a one-month delivery window ending on 2027-01-31. The target is an integrated, navigable MVP slice using synthetic data only, not a declaration that the complete ERP is finished.

The plan starts from the verified state on `develop`:

- Common contracts, executable monolith, shared environment, six ADRs, and the domain glossary are integrated.
- Access and session control (C-02), audit and operation confirmations (C-03), family/person/link registration (PB-03/PB-04), projects (PB-12), the item catalog (G-01), stock origins (G-02), and their interfaces are integrated.
- The first planning sprint/cycle (S1/Cycle 1) is technically closed, with its review evidence consolidated in `develop`.
- C-01 remains formally open through issue #11 and PR #28, pending Fabricio's review; nothing in this plan presumes that ratification.
- The remaining work is still substantial: the closed S1 tasks represent the first cycle, not the whole project.

## 2. January objective

Deliver a technically coherent MVP flow over synthetic data:

**registration and search → social assessment record (permitted blocks) → activities and participation → attendance → frequency and eligibility → point-in-time services → stock → atomic delivery → reversal → consolidated history/reports → operational rehearsal and demonstration.**

The final demonstration is planned for **2027-01-29**. The result will be reported with the checks actually executed and the blockers still open.

This delivery does not authorize production use, decommissioning of Bússola Social, real personal data, or the resolution of pending institutional decisions.

## 3. Team and responsibilities

The development capacity is **seven developers**. The two leaders also write production code, but they keep explicit review and coordination responsibilities.

| Person | Primary assignment in January |
| --- | --- |
| **Fabricio (leader + developer)** | Attendance and eligibility core (PB-15, PB-17–PB-20), technical leadership, cross-team unblocking, and review |
| **Gabriel (Biel, leader + developer)** | Activities and participation (PB-13/PB-14/PB-16), integration of eligibility and delivery (C-04), consolidated history (C-05), technical leadership, and review |
| **Gabriel (dev)** | Registration search and links (PB-05/PB-06), own-module history supply (PB-23), and the Bússola mapping/import slice (C-07/C-08) |
| **Alan** | Social assessment record (PB-07–PB-11), eligibility listings (PB-21), and reach report support (C-06) |
| **Erick** | Point-in-time services (G-03), lots and balance (G-07), delivery preparation/confirmation (G-10/G-11), and reversal (G-13) |
| **Felipe** | Inventory and Bazar transfer (G-08/G-09), transactional/idempotency work in G-11, stock/delivery reports (G-14), and reach consolidation (C-06) |
| **Paulo** | Home visit and corrections (G-04/G-05), stock entry (G-06), delivery exceptions (G-12), history supply (G-15), and operations (C-09) |
| **Both leaders** | Final homologation slice (C-10), integration decisions, review, and evidence consolidation |

### Review rule

No one approves their own work. When two developers collaborate, a third developer or a leader who did not participate in the change reviews it. The leaders may review each other's implementation work, but a change made by both leaders requires a non-participating reviewer.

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
- Deseirable reserve items (`F-R02..F-R06`, `G-R01..G-R04`, `C-R01/C-R02`) are not committed to January.
- Production rollout, Bússola decommissioning, and final institutional acceptance have their own flows.

### Out of scope

Financial donations/CRM, commercial Bazar sales and cash management, Escola Espírita, and clinical records remain outside the ERP, as defined in the PRD.

## 5. Critical path

The schedule respects these dependencies:

- `PB-06 → PB-08/PB-09 → PB-10/PB-11`
- `PB-13/PB-14 → PB-15/PB-16 → PB-17`
- `PB-17 + PB-19 → PB-20`
- `PB-20 + PB-09 + G-07 → G-10`
- `G-10 + G-03 → G-11 → G-13`
- `PB-23 + G-15 → C-05 → C-06`
- `C-07 → C-08`
- `C-04 + C-05 + C-06 + C-08 (when available) + C-09 + G-13 → C-10`

Interfaces and queries may be prepared against agreed contracts before their dependencies are fully integrated, but their acceptance requires real integration.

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
| Four weeks are not enough for the integrated slice | Confirm capacity on 2027-01-08; redistribute work immediately when a critical path slips |
| Leaders are overloaded by review plus implementation | Reserve explicit review windows and move non-critical work to other developers |
| Eligibility policy remains institutionally undefined | Keep the engine parameterized, use labeled synthetic policies in tests, and return `Pending` when evidence is insufficient |
| Bússola source remains unavailable | Keep C-07/C-08 as documented blockers; never report a synthetic import as completed migration |
| Integration is left to the last week | The 2027-01-22 checkpoint requires a candidate version and an end-to-end rehearsal |
| Newcomer work disrupts the critical path | Keep their work supervised, non-blocking, and based on synthetic scenarios |
| Scope expands into CRM, Bazar commerce, school, or clinical records | Treat it as a change request outside the January commitment |

## 9. Reporting and change control

- Weekly checkpoints on 2027-01-08, 2027-01-15, and 2027-01-22.
- Final stabilization from 2027-01-25 to 2027-01-29, with no new feature unless both leaders explicitly approve it.
- Any blocker is recorded with owner and impact, never hidden as completed work.
- The schedule document defines the concrete windows and acceptance checkpoints for this plan.
