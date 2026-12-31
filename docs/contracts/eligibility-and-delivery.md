# Eligibility and delivery (C-04)

**Draft for cross-team review.** The producer and consumer agreement is still pending. This document records the S1 review proposal from [the ERS](../ERS%20%E2%80%94%20ERP%20Social%20Luz%20da%20Esperan%C3%A7a.md#L816-L826), [C-04](../team-docs/Product-Backlog-ERP-Geral.md#L517-L525) and the [revised allocation](../plans/PLANO_DESENVOLVIMENTO_ATUALIZADO.md#L102-L121).

## Responsibilities

PB-20 evaluates a family for the effective delivery date. G-10 displays that result to the authorized operator. G-11 rechecks the official evaluation at confirmation and preserves the evaluation used for the delivery. Distribution never calculates its own eligibility, infers priority or promises a delivery from eligibility alone.

## Proposed in-process exchange

The caller supplies the authenticated operator context, the stable family identifier, a civil reference date and its applicable time zone. The producer checks authorization and resolves family membership, participation and policy for that date.

| Result field | Meaning |
| --- | --- |
| `familyId`, `referenceDate`, `timeZone` | The family and effective date under evaluation, including historical queries. |
| `status`, `reason` | One of `ELIGIBLE` (Apta), `INELIGIBLE` (Não apta), `PENDING` (Pendente) with an explicit reason. |
| `policy` | Applicable version and validity interval. Omit when no approved policy applies and explain the pending result. |
| `evaluationId`, `calculatedAt`, `version` | Evaluation reference, UTC calculation instant and an opaque revision that changes with relevant evidence, membership or policy changes. |
| `evidence` | Only authorized member and historical link references, periodic activity, period, meetings, attendance marks and frequency. Exclude restricted social records. |

A qualifying member suffices for Apta. Não apta requires conclusive evidence under the applicable policy. Missing policy or inconclusive evidence yields Pendente. A technical failure returns an error under [common errors](./common-errors.md) and never supplies an eligibility status.

## Confirmation and review

G-11 checks the evaluation reference and version for the same family and date. A relevant change requires the operator to review the updated result before confirmation. A conflict or unavailable evaluation leaves no partial stock or delivery effects. Later corrections preserve the original delivery evidence. Any exception requires the applicable approved rule and authorization. [Pending institutional decisions](./pending-institutional-decisions.md) remain open.

- [ ] PB-20 and G-10/G-11 representatives confirm the exchange, authorized evidence projection and version comparison. Link both decisions here.
- [ ] Record the leads' review and independent review of self-authored work.
- [ ] In the later integration stage, demonstrate the three states, historical dates, changed evidence or policy, and unavailability with the real producer. Synthetic examples alone cannot establish integration.
