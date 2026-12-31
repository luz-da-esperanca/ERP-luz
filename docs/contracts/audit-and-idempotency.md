# Audit and operation confirmations (C-03)

**TG-01-03 / #8** · Technical review completed for TG-01-01 on 2026-12-31 · Owner Felipe · Reviewed by Gabriel (Biel, lead)

The [shared ports](../../src/modules/shared/audit-and-idempotency.ts) cover RF-ACS-04/05 and OP-01/02. They are internal to the monolith. They grant no permissions and expose no public audit endpoint.

## Protected writes

1. The server authenticates the operator and authorizes the operation, including retries. Use the authenticated actor, never a caller-supplied author. Validate and normalize request fields under the owning module's contract.
2. Use the module's [transaction runner](../../src/server/persistence.ts). Pass the actor, operation type, [operation UUID](./common-identifiers.md) and normalized payload to `idempotency.execute`. Keep secrets out of the payload and use the dedicated secret verifier when applicable.
3. The PostgreSQL adapter serializes competing confirmations in that scope before effects. A matching retry returns the original status and body. Different content yields `409 IDEMPOTENCY_CONFLICT`. On a new operation, verify current versions and references, apply the change and record its audit entries using the same transaction.
4. The business change, audit and confirmation commit together. Any failure rolls them back. A retry after rollback can reuse the key. After a lost response, retry with the original key and content.

## Evidence for each change

Record the authenticated `actorId`, original `entityType` and `entityId`, action, and the operation ID for confirmed requests. Use the civil `factDate` to resolve historical context in the owning module. The server sets `recordedAt` in UTC. For backdated operations supply the actual fact date. When an operation takes place at registration, the default is the server's business date in `America/Sao_Paulo`.

| Action | Evidence retained |
| --- | --- |
| `CREATE` | Initial state. No prior state or reason is required. |
| `UPDATE`, `UPDATE_PROFILES`, `DEACTIVATE`, `CLOSE` | Previous and resulting state of the same entity. |
| `CORRECT` | Original and corrected values, preserving the prior entry. |
| `CANCEL`, `REVERSE` | Original fact and the resulting cancellation or reversal state. |
| `MERGE` | Original record and the resulting reference to the surviving record. Record affected entities under the same operation. |

Each change after creation requires a trimmed reason of 1–1000 characters and both snapshots. Record only necessary, authorized JSON fields. The shared adapter strips known credential keys recursively and rejects missing or empty required snapshots. The caller must omit sensitive data from free text, snapshots and confirmation bodies. The owning module enforces permissions, original references and business rules for each action. Adding an audit code does not enable an operation.

The action column stores text. Readers predating `CORRECT`, `CANCEL` and `MERGE` reject those codes. Keep reader support when rolling back after any of these actions have been recorded.

## Catalog verification (G-01)

In PR #17, [Felipe reviewed RF-EST-08](https://github.com/luz-da-esperanca/ERP-luz/pull/17#issuecomment-6408534606), [Erick confirmed the domain scope](https://github.com/luz-da-esperanca/ERP-luz/pull/17#issuecomment-6427084503) and [Felipe approved the catalog backend](https://github.com/luz-da-esperanca/ERP-luz/pull/17#issuecomment-6432237406). The [quantity tests at that revision](https://github.com/luz-da-esperanca/ERP-luz/blob/2dffefcbee9630c129f2666f550313d1e44bf409/test/modules/social-stock/quantity.test.ts) cover exact decimals and rejection of cross-unit sums.

The [catalog integration suite](../../test/server/stock-catalog.integration.test.ts) reads persisted item revisions after concurrent retries. It checks that the audit retains both units, the original scale still yields `0.300` for `0.1 + 0.2`, and the new indivisible unit rejects fractions and incompatible addition. The [catalog contract](./stock-item-catalog.md) leaves institutional precision and conversion rules pending under LAC-06. G-11 owns delivery atomicity.

## Reproduction

Use the [isolated test setup](../../README.md) with PostgreSQL 17 and synthetic data.

- `npm test -- test/modules/shared test/modules/social-stock` covers redaction, history, replay, conflict, exact quantities and unauthorized writes.
- `npm run test:integration -- test/server/database.integration.test.ts test/server/stock-catalog.integration.test.ts test/server/stock-origins.integration.test.ts` verifies audit reads, rollback, concurrency and retries in PostgreSQL.
