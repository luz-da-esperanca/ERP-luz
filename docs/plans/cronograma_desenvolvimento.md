# January 2027 Development Schedule — ERP Social Luz da Esperança

- **Date:** 2026-12-31
- **Version:** 2.1 — January assignments and review
- **Execution period:** 2027-01-04 to 2027-01-29, with contingency records through 2027-01-31
- **Companion document:** [`plano_desenvolvimento.md`](./plano_desenvolvimento.md)
- **Technical baseline:** `develop` at commit `c9f1a56`
- **Schedule status:** January targets; capacity must be confirmed in the first working week
- **Português (Brasil)** — [Versão em português](./pt-br/cronograma-desenvolvimento.md)

---

## 1. Period and operating assumption

The dates are fixed. The demonstration is on **Friday, 2027-01-29**. The final weekend adds no planned capacity.

- Six developers, including both leaders, at an estimated 6–8 hours each per week provide **108–144 gross hours** through 2027-01-22 and **36–48 hours** for stabilization, or **144–192 hours** in total.
- By 2027-01-08, compare remaining work with each person's hours after review, coordination, mentoring, integration, and corrections. Reassign work when needed. Record any unmet criteria and impact at the scheduled checkpoint.
- The five newcomers provide supervised QA/UI support outside this estimate.

## 2. Week 0 — 2027-01-01 to 2027-01-03

| Date | Focus | Result expected |
| --- | --- | --- |
| 2027-01-01 | Holiday with no mandatory work | — |
| 2027-01-02 to 2027-01-03 | Optional review of the plan and preparation notes | Team ready to start on 2027-01-04 |

No milestone depends on work during this period.

## 3. Week 1 — 2027-01-04 to 2027-01-08

| Focus | Primary responsibility | Expected result |
| --- | --- | --- |
| Close the C-01 review flow | Fabricio reviews PR #28 and issue #11. Gabriel (Biel) records the final status without presuming approval | C-01 closed or its remaining blocker explicitly recorded |
| Registration search and links | Gabriel (dev) | PB-05/PB-06 integrated |
| Personal sizes and assessment | Felipe (PB-07) and Erick (PB-08) | Verify sizes per person and integrate household data after PB-06. Protect data from the first write |
| Activities and participation | Biel | Show project selection in PB-13 and integrate PB-14 after PB-06 |
| Stock entry | Paulo | Persist a G-06 receipt against the existing catalog and origins before G-07 |
| Contracts | Fabricio and Biel | Confirm PB-15, history, and report interfaces |
| [C-04 draft](../contracts/eligibility-and-delivery.md) | Biel coordinates Fabricio (PB-20) and Erick (G-10/G-11) | Record both decisions on inputs, authorized evidence, versions, and failures. Gabriel (dev) reviews |
| Newcomer onboarding | All newcomers with assigned mentors | Environment, domain walkthrough, and first synthetic QA scripts |

**Checkpoint — 2027-01-08.** Verify PB-05–PB-08, PB-13/PB-14, and G-06. Confirm hours and reviewers. Record any C-01 or C-04 blocker before relying on the agreement.

## 4. Week 2 — 2027-01-11 to 2027-01-15

| Focus | Primary responsibility | Expected result |
| --- | --- | --- |
| Social assessment | Gabriel (dev) | Integrate PB-09–PB-11 with sensitive fields disabled |
| Mobile attendance | Fabricio, reviewed by Biel | Integrate PB-15 before PB-16 and PB-17 |
| Attendance outside the roster | Biel, reviewed by Fabricio | Integrate PB-16 with minimal registration |
| Corrections and policy | Fabricio | Integrate PB-17 and version PB-19. Prepare PB-20 against PB-06, PB-17, and PB-19 |
| Services and stock | Erick (G-03/G-07), Paulo (G-04/G-05), Felipe (G-08/G-09) | Integrate services and stock. Verify Bazar reference uniqueness |
| History and reports | Gabriel (dev) on PB-21/PB-23, Biel (C-05), Felipe (G-14/C-06), Paulo (G-15/C-09) | Prepare queries, data contracts, and the operational rehearsal |
| Newcomer track | Mentors | Run synthetic registration, attendance, and stock scripts |

**Checkpoint — 2027-01-15.** Show mobile attendance, reasoned corrections and cancellation history, versioned policy, historical links, and available balance. Check delivery integration readiness.

## 5. Week 3 — 2027-01-18 to 2027-01-22

| Focus | Primary responsibility | Expected result |
| --- | --- | --- |
| Frequency and eligibility | Fabricio | Integrate PB-18 and PB-20 |
| Listings and history | Gabriel (dev) | Integrate PB-21 after PB-20 and PB-23 after PB-18 |
| Confirmation and reversal | Erick, with Felipe on G-11 | Rehearse G-10, atomic G-11, and G-13 early enough to feed reports |
| Delivery exceptions | Paulo | Verify G-12 under LAC-03. A reason alone cannot authorize an exception |
| Eligibility and delivery | Biel with Fabricio, Erick, Felipe, and Paulo | Exercise C-04 with the real service, all three states, historical dates, changed evidence, and unavailability |
| History and reach | Paulo (G-15), Biel (C-05), Felipe (G-14/C-06) | Reconcile totals after reversal using integrated module data |
| Bússola | Gabriel (dev) | Map the export and cutover in C-07 or record missing inputs. Check source authorization and remaining hours before C-08. Protect PB-23 and document any blocker |
| Operations and acceptance | Paulo (C-09) and both leaders (C-10 preparation) | Rehearse backup and restore. Collect evidence and identify missing criteria |
| Newcomer track | Mentors | Collect end-to-end synthetic and mobile usability evidence |

**Checkpoint — 2027-01-22.** Rehearse the candidate end to end. Record concurrent requests, retries, rollback, reversal, access denials, consolidated totals, and blockers. Freeze scope.

## 6. Stabilization — 2027-01-25 to 2027-01-29

| Date range | Focus | Result expected |
| --- | --- | --- |
| 2027-01-25 to 2027-01-27 | Fix rehearsal blockers. Only in this window may both leaders jointly approve a feature exception with recorded impact and tests | Independent PR approval and passing regression tests for affected flows |
| 2027-01-28 | Final review, operation manual, training notes, and demonstration script | Evidence package ready |
| 2027-01-29 | Final technical demonstration and delivery record | Both leaders record the version, verification results, and blockers. Mark the demonstration partial if any required criterion fails |

## 7. Contingency — 2027-01-30 and 2027-01-31

This weekend is reserved only for closing records or an unavoidable correction. It is not planned development capacity.

- If a critical integration fails after 2027-01-29, the incident, owner, and impact are recorded without misrepresenting the delivery.
- No scope expansion, migration claim, or production authorization happens during contingency.

## 8. Working cadence

- Short daily progress and blocker updates, in person or asynchronously.
- Continuous integration during the week, avoiding last-day integration risk.
- Reserve coding and review time for both leaders. Use the [review assignments](./plano_desenvolvimento.md#3-team-and-responsibilities) and replace any reviewer who contributes to a PR.
- PRs target `develop`. Merge requires green CI and a reviewer who did not author the change.
- During stabilization, follow section 6. No feature exceptions after 2027-01-27.

## 9. Dependency gates

| Gate | Requirement to proceed |
| --- | --- |
| PB-06 → PB-08 → PB-09 | Historical links precede household data and declared needs |
| PB-08 + PB-09 → PB-10 | PB-11 can proceed after PB-08. Protect the first write |
| PB-06 + PB-13 → PB-14 | Use existing PB-04 and the PB-12 project API for activities |
| PB-14 → PB-15 | PB-16 and PB-17 can proceed in parallel after PB-15 |
| PB-06 + PB-17 + PB-19 → PB-20 | PB-13 unlocks PB-19, PB-17 unlocks PB-18, PB-20 unlocks PB-21 |
| PB-13 → G-03 | G-04 and G-05 require G-03 |
| G-06 → G-07 | G-08 needs G-07. G-09 needs both G-06 and G-07 |
| PB-09 + PB-20 + G-07 → G-10 | Use PB-04, needs, official eligibility, and available balance |
| G-10 + G-03 → G-11 | Confirm with C-03 before reversal in G-13 |
| PB-20 + G-11 + G-12 → C-04 | G-12 requires G-10 and PB-20. Use the real producer |
| PB-23 + G-15 → C-05 | PB-23 needs PB-06, PB-10, PB-18. G-15 needs G-05, G-11, G-13 |
| C-05 + PB-18 + PB-21 + G-14 → C-06 | G-14 needs G-08, G-09, G-11, and G-13 |
| C-07 → C-08 | Require PB-06, PB-10, PB-17, G-05, G-11, G-08, an authorized source, stable IDs, and cutover rules. Reconcile before acceptance |
| C-10 | Full acceptance requires C-04, C-05, C-06, C-08, C-09, and G-13 |

## 10. Newcomer track schedule

| Week | Activity |
| --- | --- |
| Week 1 | Onboarding, environment access with synthetic data, domain glossary, and first registration QA scripts |
| Week 2 | Attendance and stock scripts, form usability observations, and issue reporting |
| Week 3 | End-to-end synthetic scenarios, mobile checks, and evidence collection |
| Stabilization | Regression support, training notes, and demonstration support |

All newcomer work is supervised and non-blocking. None of it substitutes for developer tests or formal review.

## 11. Acceptance summary for 2027-01-29

The January delivery is accepted only when:

1. The integrated flow runs over synthetic data in a navigable environment.
2. Relevant unit, integration, typecheck, lint, and build checks actually pass.
3. Protected operations enforce server authorization, audit, and operation confirmation.
4. Atomic delivery, repeated confirmation, concurrent balance handling, and reversal behave as required.
5. Eligibility preserves evidence and returns `Pending` when policy or evidence is insufficient. A technical failure reports unavailability without changing stock.
6. Reports explain totals without double counting and respect profiles.
7. The backup and restore rehearsal is documented. Track HTTPS, protected backups, paper contingency, and the operations manual separately for full C-09 acceptance.
8. Every open blocker has an owner and an explicit impact.

A synthetic demonstration never completes C-08, C-10 institutional acceptance, production rollout, or Bússola decommissioning.
