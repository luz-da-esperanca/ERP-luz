# Common Contracts

Technical documentation for the C-01 common contracts. All canonical documents are in English. Files with `.pt-BR.md` are local translations for personal review only and **must not be committed**.

## Index

| Contract / Artifact | Canonical | Version | Status | Owner | Reviewers | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Identifiers (C-01 item 1) | [`common-identifiers.md`](./common-identifiers.md) | 1.0-rc.1 | Approved for S1 | Felipe (@FelipeeMartinns) | Fabricio (@Fabricio-Fontenele), Gabriel (lead) (@Gabriel-afk-9), Alan (@alanrcastro100) | Linked to [ADR-0002](../adr/0002-common-identifiers-and-idempotency-keys.md). |
| Errors (C-01 item 2) | [`common-errors.md`](./common-errors.md) | 1.0-rc.1 | Approved for S1 | Felipe (@FelipeeMartinns) | Fabricio (@Fabricio-Fontenele), Gabriel (lead) (@Gabriel-afk-9), Alan (@alanrcastro100) | Linked to [ADR-0003](../adr/0003-problem-details-error-contract-and-boundary-translation.md). |
| API contracts (C-01 item 3) | [`common-api-contracts.md`](./common-api-contracts.md) | 1.0-rc.1 | Approved for S1 | Felipe (@FelipeeMartinns) | Fabricio (@Fabricio-Fontenele), Gabriel (lead) (@Gabriel-afk-9), Alan (@alanrcastro100) | Reuses identifiers and error contracts. |
| Ownership matrix (C-01 item 4) | [`ownership.md`](./ownership.md) | 1.0-rc.1 | S1 ownership confirmed by Alan and Felipe | Felipe (@FelipeeMartinns) & Alan (@alanrcastro100) | Fabricio (@Fabricio-Fontenele), Gabriel (lead) (@Gabriel-afk-9) | Single owner per common item. |
| Executable environment (C-01 item 5) | [`shared-environment.md`](./shared-environment.md), [`../../README.md`](../../README.md) | 0.1.0 | Integrated and independently verified | Felipe (@FelipeeMartinns); bootstrap advanced by Fabricio | Independent review required | Single package, Fastify + React, Prisma, operational endpoints, tests, and quality gates. |
| Git Flow & migrations (C-01 item 6) | [`git-flow-and-migrations.md`](./git-flow-and-migrations.md) | 1.0-rc.1 | Confirmed by Felipe and approved for S1 | Alan (@alanrcastro100) | Fabricio (@Fabricio-Fontenele), Gabriel (lead) (@Gabriel-afk-9), Felipe (@FelipeeMartinns) | Unblocks C-01 item 5 shared environment. |
| Domain glossary & ADRs (C-01 item 7) | [`../../GLOSSARY.md`](../../GLOSSARY.md), [`../adr/`](../adr/) | 1.0-rc.1 | Ratified by both leads | Alan (@alanrcastro100); Fabricio authors bootstrap ADR-0006 | Independent review required for self-authored artifacts | ADRs `0001` to `0006` + root `GLOSSARY.md`. |
| Pending LAC decisions (C-01 item 8) | [`pending-institutional-decisions.md`](./pending-institutional-decisions.md) | 1.0-rc.1 | Register reviewed. All LAC decisions remain `PENDING` | Alan (@alanrcastro100) | Fabricio (@Fabricio-Fontenele), Gabriel (lead) (@Gabriel-afk-9), Felipe (@FelipeeMartinns) | Covers `LAC-01`, `02`, `04`, `07`, `11` and `03`..`13`. |
| Review & S1 scope boundary (C-01 items 9–10) | [`c-01-review-and-approval-evidence.md`](./c-01-review-and-approval-evidence.md) | 1.0.0 | Both technical decisions recorded on 2026-12-31 | Alan (@alanrcastro100) & Felipe (@FelipeeMartinns) | Fabricio (@Fabricio-Fontenele), Gabriel (lead) (@Gabriel-afk-9), with independent review of Fabricio's bootstrap | Tracks executor alignment, reviewer sign-off, and S1 boundary. |

| Access and session (C-02) | [`access-and-session.md`](./access-and-session.md) | 1.1-rc.2 | Reviewed for TG-01-01; formal cross-team approval pending | Alan, with Kaua | Fabricio and Gabriel (lead) | Public authentication contract, explicit profiles, secure session lifecycle, and browser CSRF defense. |
| Audit and operation confirmations (C-03) | [`audit-and-idempotency.md`](./audit-and-idempotency.md) | 0.1.0 | Technical review completed for TG-01-01 | Felipe | Biel and Fabricio | Shared transaction, audit history and retry guarantees for TG-01-03. |
| Institutes and projects (PB-12) | [`institutes-and-projects.md`](./institutes-and-projects.md) | 1.0-rc.1 | Implementation candidate; review pending | Alan | Fabricio and Kaua | Optional non-exclusive institute links, validity, history, and protected operations. |
| Stock origins (G-02 / RF-EST-02) | [`stock-origins.md`](./stock-origins.md) | 0.1.0 | Reviewed for TG-01-01; implementation integrated | Samuel (@Zidan-09) | Paulo (@PaulEvezely) | Donation-origin catalog without CRM or valuation; server-side authorization, audit, and idempotent creation. `LAC-08`, `LAC-09`, `LAC-11` remain pending. |
| Stock item catalog (TG-01-02 / G-01) | [`stock-item-catalog.md`](./stock-item-catalog.md) | 0.2.0 | Reviewed for TG-01-01; backend approved and UI integrated | Erick | Felipe | Items, categories, explicit unit precision, size/numbering options, historical revisions, and exact quantities. |
| Family, person and family link (TF-01-02 / PB-03 / PB-04) | [`family-person-and-links.md`](./family-person-and-links.md) | 0.2.1 | Implementation candidate; review pending | Gabriel (dev) (`@gaboliveira-alt`) | Fabricio (`@Fabricio-Fontenele`) | Family and person registration, consultation and atomic initial family link implemented. `LAC-02` remains pending. |
| Eligibility and delivery (C-04) | [Review proposal](./eligibility-and-delivery.md) | Draft | Pending cross-team agreement | PB-20 and G-10/G-11 owners | Fabricio and Gabriel (lead) | See the proposal for open review items. |

Local `.pt-BR.md` translations are excluded from version control and are not canonical contract files.

## Rules

- The C-01 review register records the S1 technical decision. Each later change requires its own review.
- No public response may expose stack traces, credentials, or internal details (RNF-SEG-04).
- Errors and identifiers follow the rules in these contracts. Other modules must not create parallel schemes.
- Portuguese is used for product UI text; technical documentation is in English.
- Changes are versioned in this repository and require review.

## C-01 approval evidence

The [review register](./c-01-review-and-approval-evidence.md) records both lead decisions for S1, cross-team alignment and the scope of acceptance. It supersedes the review status recorded in the original proposals. The [shared environment](./shared-environment.md) includes the independent clean-clone verification. The [institutional decisions](./pending-institutional-decisions.md) remain open.
