# Family, Person and Family Link Contract (`TF-01-02` / `PB-03` / `PB-04`)

- **Status:** Implementation candidate — review pending
- **Version:** 0.2.1
- **Owner:** Gabriel (dev) (`@gaboliveira-alt`)
- **Reviewer:** Fabricio (`@Fabricio-Fontenele`)
- **Source:** `TF-01-02`, `PB-03`, `PB-04`, `RF-CAD-01`, `RF-CAD-02`, `RF-CAD-03`, `RF-CAD-08`, `RF-CAD-11`, `VAL-01` to `VAL-04`, `VAL-07`, `OP-01` to `OP-04`, `LAC-02`
- **Dependencies:** [Common Identifiers](./common-identifiers.md), [Common Errors](./common-errors.md), [Common API Contracts](./common-api-contracts.md), [Access and Session](./access-and-session.md), [Pending Institutional Decisions](./pending-institutional-decisions.md)

## 1. Purpose

Define the server contract for the registration module: creating and consulting a Family (`RF-CAD-01`), creating an Assisted Person with a valid unique personal CPF (`RF-CAD-02`, `VAL-02`), and recording the Family Link that binds the two (`RF-CAD-03`).

The protected React registration screen at `/registration` consumes these operations for the `TF-01-03` flow.

The form keeps the operation key in memory until confirmation or explicit cancellation. After a lost response it reuses that key so the server compares normalized content. A `409 IDEMPOTENCY_CONFLICT` blocks resubmission until the operator explicitly starts a new operation. On return to the tab, the form remains hidden and inert during session verification. Only the same authorized operator can resume the draft. Leaving the form, reloading the page or losing access discards it. The client never writes the draft or the CPF to browser storage.

## 2. Implementation status

| Part | Requirement | Status |
| --- | --- | --- |
| Family create and consultation | `RF-CAD-01`, `RF-CAD-08` (`PB-03`) | Implemented in PB-03 |
| Person create with valid unique CPF | `RF-CAD-02`, `RF-CAD-08` (`PB-04`) | Implemented for standalone social assistance registration |
| Family link, atomic minimum registration | `RF-CAD-03`, `RF-CAD-11` (`PB-04`) | Implemented for standalone social assistance registration |

The form accepts civil dates as `dd/mm/yyyy` or eight digits in day-month-year order. Pasted ISO calendar dates are displayed in Brazilian order on blur or submission. It rejects partial or impossible dates before submission and sends calendar dates as `YYYY-MM-DD` without a time zone conversion. A blank birth date remains unknown. Oversized entries stay editable. Field errors identify the affected controls and reveal collapsed complementary fields. A missing or inconsistent creation confirmation keeps the draft and operation key available for retry.

Before selecting a newly created family, the client checks its UUIDv7, canonical family number, creation timestamp and all six normalized fields. Before clearing a person draft, it verifies the person and link identifiers, selected family, link start, open end, normalized kinship, name and birth information. Operation keys still accept UUIDv4 or UUIDv7. The client displays a CPF conflict only for person creation.

The [registration integration test](../../test/modules/registration/registration-ui.integration.test.ts) exercises React in jsdom through an HTTP listener and a disposable PostgreSQL database. It reopens registration, searches by family number and name, and reads the stored address, contacts, people, known and unknown birth dates, and links. It also covers a lost response and correction of a duplicate CPF.

## 3. Domain rules and the pending `LAC-02` state

### 3.1 Family number (`RF-CAD-01`, `ADR-0002`)

- The number is **server allocated** from a PostgreSQL sequence and formatted as `FAM-` plus a six-digit zero-padded suffix (`FAM-000001`).
- It is unique, never reused, and **immutable**: a `BEFORE UPDATE` trigger rejects any change to `number`, and a `CHECK` constraint rejects a value that is not in the canonical format. The client never supplies it.
- It is a human-readable registry key. It is **not** an identity key and never appears in audit snapshots as an entity identifier; the internal UUIDv7 `id` remains the identity (`ADR-0002`).

### 3.2 Optional family data (`RF-CAD-01`, `RF-CAD-08`, `VAL-01`, `VAL-12`)

Every registration field is optional. Absence is stored as `null` and returned as `null`; it is never replaced by a default, a zero, an empty string or a placeholder.

| Field | Type | Bound | Normalization |
| --- | --- | --- | --- |
| `name` | string or `null` | `1..150` | Trimmed; blank means absent |
| `address` | string or `null` | `1..200` | Trimmed; blank means absent |
| `neighborhood` | string or `null` | `1..100` | Trimmed; blank means absent |
| `postalCode` | string or `null` | exactly 8 digits | Accepts `69000000` or `69000-000`; stored as `69000-000` |
| `locationType` | `URBAN`, `RURAL` or `null` | closed list | Enforced again by a PostgreSQL enum |
| `phone` | string or `null` | `8..20` characters after trimming | At least one ASCII digit. Only digits, `(`, `)`, `-`, `+` and ordinary spaces are allowed. Blank means absent. |

An informed value that is malformed is **rejected** with a field error; it is never dropped silently (`VAL-01`, `VAL-12`).

### 3.3 What this contract deliberately does not do

- It creates no financial CRM, no donation valuation and no commercial stock record.
- It does not require or assign a Family Reference Person (`titular`). `LAC-02` is pending, so a Family may be created with no `titular` and none is designated automatically (`RF-CAD-04`, `AC-26`).
- It does not count members, close families or edit family data; those belong to `PB-06`.

## 4. Authorization matrix (`RF-ACS-03`, `OP-09`)

Profiles follow the ERS 2.3 responsibilities. The profile matrix itself remains a proposal under `LAC-08`.

| Operation | Allowed profiles |
| --- | --- |
| `GET /api/v1/families` | `COORDINATOR`, `SOCIAL_ASSISTANCE`, `PERIODIC_ACTIVITY`, `POINT_IN_TIME_SERVICE`, `STOCK_DISTRIBUTION` |
| `GET /api/v1/families/number/:number` | same as above |
| `GET /api/v1/families/:id` | same as above |
| `POST /api/v1/families` | `COORDINATOR`, `SOCIAL_ASSISTANCE` |

All three GET endpoints apply the same field rules to every returned family, including filtered list items (`RF-ACS-03`, `AC-09`).

- A current `COORDINATOR` or `SOCIAL_ASSISTANCE` profile authorizes the full nine-field response in §5.1, including when combined with another profile.
- Other authorized readers receive exactly `id`, `number` and `name`. A missing name is `null`. The server omits all contact, location and creation fields. Clients must distinguish withheld fields from explicitly absent values.

A user holding only `ADMIN` or `BAZAR` receives `403 FORBIDDEN`. An expired or absent session receives `401 AUTH_REQUIRED`. The server checks current permissions for every request, including retries (`OP-09`).

## 5. Family endpoints

### 5.1 `POST /api/v1/families`

- **Headers:** `Idempotency-Key: <UUIDv4|UUIDv7>` (required, `OP-02`).
- **Request body:** all fields optional.

```json
{
  "name": "Família dos Santos",
  "address": "Rua das Flores, 120",
  "neighborhood": "Jardim Esperança",
  "postalCode": "69000000",
  "locationType": "URBAN",
  "phone": "(92) 98888-7777"
}
```

- **Response `201 Created`:**

```json
{
  "id": "0199a1b2-7c8a-7def-8123-456789abcdef",
  "number": "FAM-000001",
  "name": "Família dos Santos",
  "address": "Rua das Flores, 120",
  "neighborhood": "Jardim Esperança",
  "postalCode": "69000-000",
  "locationType": "URBAN",
  "phone": "(92) 98888-7777",
  "createdAt": "2026-12-28T12:00:00.000Z"
}
```

These nine keys are the complete response surface; an unknown request field returns `400 INVALID_REQUEST`.

### 5.2 `GET /api/v1/families`

Query parameters: `number` (exact match, case-insensitive), `search` (case-insensitive literal substring of `name`), `page` (positive integer, default `1`), `pageSize` (`1..100`, default `20`). The search treats `%`, `_` and backslash literally for both items and totals.

Response `200 OK` uses the common page envelope: `items`, `page`, `pageSize`, `totalItems`, `totalPages`. Unknown or malformed query parameters return `400 INVALID_REQUEST`.

### 5.3 `GET /api/v1/families/number/:number`

Returns the family with that exact number, or `404 RESOURCE_NOT_FOUND`. This endpoint reads the number from the path. The list endpoint also supports the number filter in §5.2.

### 5.4 `GET /api/v1/families/:id`

Returns the family by internal UUIDv7 `id`, or `404 RESOURCE_NOT_FOUND` for an unknown or malformed identifier.

## 6. Validation, errors and guarantees

| Situation | Status | `code` | `errors[].field` |
| --- | --- | --- | --- |
| Missing or malformed `Idempotency-Key` | `400` | `INVALID_REQUEST` | — |
| Unknown body or query field | `400` | `INVALID_REQUEST` | — |
| No session or expired session | `401` | `AUTH_REQUIRED` | — |
| Profile not allowed | `403` | `FORBIDDEN` | — |
| Unknown family | `404` | `RESOURCE_NOT_FOUND` | — |
| Same key, different payload | `409` | `IDEMPOTENCY_CONFLICT` | — |
| Wrong type, length, enum or format | `422` | `VALIDATION_FAILED` | `name`, `address`, `neighborhood`, `postalCode`, `locationType`, `phone` |

Field codes are `INVALID_FORMAT`, `INVALID_LENGTH` and `INVALID_ENUM`.

**Transaction guarantees (`OP-01`, `OP-02`, `RF-ACS-04`, `RF-ACS-05`):**

- The family row, its audit entry and its idempotency confirmation are written in **one transaction**. A failure leaves no partial family and no partial history.
- Replaying the same `Idempotency-Key` with the same normalized payload returns the original `201` body; a different payload returns `409`.
- The audit entry is `entityType: "FAMILY"`, `action: "CREATE"`, `before: null`, `after` equal to the response body, with the authenticated `actorId` and `operationId`.
- The family number allocation follows PostgreSQL sequence semantics: rolled-back attempts leave gaps, and gaps never expose a reused number.

## 7. Person endpoints

### 7.1 `POST /api/v1/persons`

Creates an Assisted Person and the initial Family Link in one transaction with audit and idempotency confirmation (`RF-CAD-11`, `OP-01`, `OP-02`). Failure leaves no partial registration.

- **Headers:** `Idempotency-Key` (required).
- **Request body:**

```json
{
  "name": "Maria da Silva",
  "cpf": "123.456.789-09",
  "birthDate": "1990-04-12",
  "familyId": "0199a1b2-7c8a-7def-8123-456789abcdef",
  "kinship": "MOTHER",
  "linkStartDate": "2026-12-28"
}
```

| Field | Rule |
| --- | --- |
| `name` | Required, trimmed, `1..150` (`VAL-01`) |
| `cpf` | Required, `VAL-02`: 11 digits with leading zeros preserved, usual mask or digits only, normalized before comparison; letters, wrong length, repeated digits and bad check digits are rejected without reusing part of a malformed input. The normalized CPF belongs to exactly one person |
| `birthDate` | Optional `YYYY-MM-DD`; `null` means "unknown" and is flagged, never replaced by a fictional date (`VAL-03`, `LAC-02`) |
| `familyId` | Required UUID of an existing family authorized for the actor (`VAL-07`) |
| `kinship` | Optional text up to 150 characters. Store only when supplied and applicable. Never infer kinship. |
| `linkStartDate` | Inclusive civil date (`YYYY-MM-DD`) from the registration or service context. The client supplies this context without requiring additional personal data. Never substitute the server clock for a missing fact date (`VAL-03`, `VAL-04`). |
| `sex`, `documentId`, `occupation`, `educationLevel` | Optional text up to 150 characters each (`RF-CAD-02`, `PB-04`) |
| `phone` | Optional text, 8 to 20 characters when present, following §3.2 |

No `titular` field exists in this payload: `LAC-02` is pending, so none may be required or assigned (`AC-26`).

The `201 Created` response contains `id` (person UUIDv7), `name`, `birthDate`, `birthDateUnknown` and the new `familyLink` from §8. For an omitted or unknown birth date, return `birthDate: null` and `birthDateUnknown: true`. For a known date, return the civil date and `false`. A supplied date must exist, be no later than the link start and never be in the future.

| Failure | Expected response |
| --- | --- |
| Missing or malformed operation key, unknown input field | `400 INVALID_REQUEST` |
| Invalid registration data | `422 VALIDATION_FAILED` with the affected request field and a common field code such as `REQUIRED_FIELD` or `INVALID_FORMAT` |
| Unknown family | `404 RESOURCE_NOT_FOUND` |
| Duplicate normalized CPF, including concurrent creation | `409 DUPLICATE_RESOURCE` without identifying the existing person (`AC-20`) |
| Same operation key with changed normalized content | `409 IDEMPOTENCY_CONFLICT` |

An authorized retry with identical normalized content returns the original `201` response. Never echo CPF in a response, error or log. The server binds the normalized CPF to the operation using the shared salted secret verifier. The ordinary payload digest excludes the CPF. Both audit entries share the actor, operation ID and civil link start date. The person snapshot contains only the person ID, name, birth date and unknown flag. The link snapshot includes both identifiers, the link ID, period and kinship. The idempotency confirmation stores the public creation response.

The registration client supplies the effective date explicitly. The server rejects invalid or future start dates using the São Paulo business date. The client rejects incomplete birth dates before submission. A blank birth date remains unknown. Optional text values are trimmed and blank values become `null`. The five complementary text fields use the same technical length bound as the name, measured in UTF-16 code units after trimming. Oversized input returns `422 VALIDATION_FAILED` with `INVALID_LENGTH` and the affected field. Values are never truncated.

### 7.2 `GET /api/v1/persons` and `GET /api/v1/persons/:id`

- The list accepts `search` (case-insensitive literal name substring), `familyId`, `page` and `pageSize`. It returns `200` with the page envelope in §5.2. Each item contains `id`, `name` and `familyLinks`, an array of authorized links from §8. Apply record permissions before counting or paging.
- The detail endpoint returns `200` with one such object. A full registration view also contains `birthDate` and `birthDateUnknown` as in §7.1, plus `sex`, `documentId`, `occupation`, `educationLevel` and `phone` as strings or explicit `null` values. An unknown person returns `404 RESOURCE_NOT_FOUND`.
- Never use CPF as a path or query identifier (`ADR-0002`, `RNF-SEG-04`). Malformed or unsupported query parameters return `400 INVALID_REQUEST`.

### 7.3 Authorization for PB-04

The [access contract](./access-and-session.md) defines the following responsibilities for synthetic development. The standalone person endpoints and screen require `SOCIAL_ASSISTANCE`. The institutional access matrix for real data remains pending under `LAC-08`.

| Scope | Expected access |
| --- | --- |
| `SOCIAL_ASSISTANCE` | Create a person with a family link and consult authorized registration records, including full detail. |
| `POINT_IN_TIME_SERVICE` | Minimum registration requires an authorized service context. The standalone endpoints deny this profile alone. A service-specific workflow must verify the context before granting limited access. |
| Other profiles | No implicit registration access. Attendance and delivery workflows must authorize their own limited projections. |

Check the session, operation, record and fields on the server, including the target family and every returned link. Missing or expired sessions return `401 AUTH_REQUIRED`. Insufficient permission returns `403 FORBIDDEN` without revealing personal data, counts or partial writes.

## 8. Family link rules

Migration `20261229140000_register_persons_and_family_links` adds `persons` and `family_links`. The PostgreSQL installation must provide `btree_gist`, and the migration role must be able to enable it unless it is already enabled. The extension supplies UUID equality for a GiST exclusion constraint that enforces non-overlap even for concurrent writes. The application role requires no extension management permissions. Existing family rows are unchanged.

Each full link contains `id` (link UUIDv7), `familyId` (family UUIDv7), `kinship` (string or `null`), `startDate` (the supplied `linkStartDate`) and `endDate` (civil date or `null` for an open link). The enclosing person supplies the person identifier. A limited family reference contains only `familyId`.

- A link is a half-open period `[startDate, endDate)`; `endDate`, when present, is strictly greater than `startDate` (`VAL-04`).
- The same person–family pair may not have overlapping periods. A period may start exactly when the previous one ends.
- Simultaneous links to different families are **not** decided here: `LAC-02` is pending and no such rule may be invented.
- Person and link are created together or not at all (`RF-CAD-11`, `OP-01`).
- The absence of a `titular` never blocks a link (`RF-CAD-03`, `AC-26`).

## 9. Open points owned by `LAC-02`

`LAC-02` remains pending. This contract therefore fixes nothing about: birth date obligation, simultaneous families, the number and criteria of reference persons, retroactive link correction, or unification of old duplicates. Each stays unimplemented until an approved decision exists.
