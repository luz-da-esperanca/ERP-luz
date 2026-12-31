# January 2027 Development Schedule — ERP Social Luz da Esperança

- **Date:** 2026-12-31
- **Version:** 2.0 — one-month rebaseline
- **Execution period:** 2027-01-04 to 2027-01-29, with contingency records through 2027-01-31
- **Companion document:** [`plano_desenvolvimento.md`](./plano_desenvolvimento.md)
- **Technical baseline:** `develop` at commit `c9f1a56`
- **Schedule status:** January targets; capacity must be confirmed in the first working week

---

## 1. Period and operating assumption

The delivery target is **Friday, 2027-01-29**. The final weekend is reserved only for closing records and unavoidable contingency; it does not provide planned working capacity.

The initial capacity assumption, inherited from the previous planning baseline and still to be confirmed per person, is **6–8 hours per developer per week**:

- Seven developers over four weeks provide roughly **168–224 gross hours**.
- Leadership, review, meetings, integration, and corrections must be discounted before declaring the January target feasible.
- The five newcomers work on the supervised QA/UI track and are not counted in this development capacity.

## 2. Week 0 — 2027-01-01 to 2027-01-03

| Date | Focus | Result expected |
| --- | --- | --- |
| 2027-01-01 | Holiday; no mandatory capacity | — |
| 2027-01-02 to 2027-01-03 | Optional review of the plan and preparation notes | Team ready to start on 2027-01-04 |

No milestone depends on work during this period.

## 3. Week 1 — 2027-01-04 to 2027-01-08

| Focus | Primary responsibility | Expected result |
| --- | --- | --- |
| Close the C-01 review flow | Fabricio reviews PR #28 and issue #11; Gabriel (Biel) records the final status without presuming approval | C-01 closed or its remaining blocker explicitly recorded |
| Registration search and links | Gabriel (dev) | PB-05/PB-06 integrated |
| Social assessment foundations | Alan | PB-07/PB-08 started against the agreed contract |
| Activities and participation | Gabriel (Biel) | PB-13/PB-14 integrated or ready for integration |
| Stock entry | Paulo | G-06 progressing on the existing catalog and origins |
| Cross-team contracts | Fabricio and Gabriel (Biel) | PB-15, eligibility, delivery, history, and report contracts confirmed |
| Newcomer onboarding | All newcomers with assigned mentors | Environment, domain walkthrough, and first synthetic QA scripts |

**Checkpoint — 2027-01-08:** registration/search and activities show verifiable progress, stock entry is under way, capacity is confirmed, and any C-01 blocker is explicit.

## 4. Week 2 — 2027-01-11 to 2027-01-15

| Focus | Primary responsibility | Expected result |
| --- | --- | --- |
| Social assessment record | Alan, with Gabriel (Biel) reviewing | PB-09–PB-11 integrated, with sensitive fields disabled |
| Attendance | Gabriel (Biel), with Fabricio reviewing | PB-15/PB-16 integrated |
| Corrections and policy engine | Fabricio | PB-17 integrated; PB-19 parameterized and versioned |
| Point-in-time services | Erick and Paulo | G-03–G-05 integrated |
| Stock continuity | Erick, Felipe, and Paulo | G-07–G-09 integrated, with Bazar reference uniqueness |
| Eligibility preparation | Fabricio and Alan | PB-20 ready to consume PB-17 and PB-19 |
| Reports and operation preparation | Alan, Felipe, and Paulo | PB-21/PB-23, G-14/G-15, C-05/C-06, and C-09 contracts prepared |
| Newcomer track | Mentors | Registration, attendance, and stock QA scripts executed with synthetic data |

**Checkpoint — 2027-01-15:** attendance and stock are verifiable, PB-17/PB-19 are ready for eligibility, and the delivery integration plan is confirmed.

## 5. Week 3 — 2027-01-18 to 2027-01-22

| Focus | Primary responsibility | Expected result |
| --- | --- | --- |
| Frequency and eligibility | Fabricio and Alan | PB-18, PB-20, PB-21, and PB-23 integrated |
| Delivery preparation and confirmation | Erick, Felipe, and Paulo | G-10–G-13 integrated, including atomic confirmation and reversal |
| Delivery exceptions | Paulo, with Gabriel (Biel) reviewing | G-12 integrated without inventing institutional blocking policy |
| Real cross-module integration | Gabriel (Biel), Fabricio, Erick, and Felipe | C-04 validated with the real eligibility service; no mock accepted as completion |
| Consolidated history and reach | Gabriel (Biel), Alan, Felipe, and Paulo | C-05/C-06 and G-14/G-15 integrated over real module data |
| Bússola migration slice | Gabriel (dev), supported by Alan | C-07/C-08 progress only if an authorized source exists; otherwise the blocker is recorded |
| Operational rehearsal | Paulo | Backup and restoration rehearsal for C-09 |
| Newcomer track | Mentors | End-to-end synthetic scripts and mobile usability evidence |

**Checkpoint — 2027-01-22:** candidate version with an end-to-end rehearsal, concurrency and reversal evidence, consolidated reports, and an explicit list of remaining blockers.

## 6. Stabilization — 2027-01-25 to 2027-01-29

| Date range | Focus | Result expected |
| --- | --- | --- |
| 2027-01-25 to 2027-01-27 | Fix blockers found in the candidate rehearsal; no new feature without explicit approval from both leaders | Regression suite green for the affected flows |
| 2027-01-28 | Final review, operation manual, training notes, and demonstration script | Evidence package ready |
| 2027-01-29 | Final technical demonstration and delivery record | January MVP delivered with its actual verification results and open blockers |

## 7. Contingency — 2027-01-30 and 2027-01-31

This weekend is reserved only for closing records or an unavoidable correction. It is not planned development capacity.

- If a critical integration fails after 2027-01-29, the incident, owner, and impact are recorded without misrepresenting the delivery.
- No scope expansion, migration claim, or production authorization happens during contingency.

## 8. Working cadence

- Short daily progress and blocker updates, in person or asynchronously.
- Continuous integration during the week, avoiding last-day integration risk.
- Reserved review windows for both leaders so review time does not consume implementation capacity silently.
- PRs target `develop`; merge requires green CI and a reviewer who did not author the change.
- From 2027-01-25 onward, only blockers, corrections, documentation, and rehearsal work enter the plan.

## 9. Dependency gates

| Gate | Requirement to proceed |
| --- | --- |
| PB-06 → PB-08/PB-09 | Historical family links available |
| PB-14 → PB-15 | Participation periods available for attendance |
| PB-15 → PB-17 | Held meetings with marks available |
| PB-17 + PB-19 → PB-20 | Corrections and versioned policy available |
| PB-20 + PB-09 + G-07 → G-10 | Official eligibility, declared needs, and available balance available |
| G-10 + G-03 → G-11 | Delivery preparation and point-in-time service available |
| G-11 → G-13 | A confirmed delivery exists before reversal |
| PB-23 + G-15 → C-05 | Both fronts supply history facts |
| C-05 + PB-18 + PB-21 + G-14 → C-06 | Consolidated history and module reports available |
| C-07 → C-08 | Authorized source, stable identifiers, and cutover conditions exist |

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
5. Eligibility preserves evidence and returns `Pending` when policy or evidence is insufficient.
6. Reports explain totals without double counting and respect profiles.
7. The operational rehearsal is recorded.
8. Every open blocker has an owner and an explicit impact.

A synthetic demonstration never completes C-08, C-10 institutional acceptance, production rollout, or Bússola decommissioning.
