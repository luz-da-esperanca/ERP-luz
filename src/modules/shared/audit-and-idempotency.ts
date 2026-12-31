import { requireChangeReason } from './change-reason.ts';
import { createHash } from 'node:crypto';
import { invalidRequestError } from './errors.ts';
import {
  currentBusinessDateInSaoPaulo,
  generateUuidV7,
  isUuidV4OrV7,
  validateFactDate,
} from './identifiers-and-time.ts';

const SENSITIVE_AUDIT_KEYS = new Set([
  'password', 'passwordhash', 'secret', 'secrethash',
  'token', 'rawtoken', 'tokenhash', 'sessiontoken', 'sessiontokenhash',
  'csrftoken', 'csrftokenhash', 'xcsrftoken', 'authorization', 'cookie', 'setcookie',
]);

export const AUDIT_ACTIONS = [
  'CREATE', 'UPDATE', 'CORRECT', 'CANCEL', 'MERGE', 'REVERSE',
  'CLOSE', 'DEACTIVATE', 'UPDATE_PROFILES',
] as const;
export type AuditAction = typeof AUDIT_ACTIONS[number];

export interface AuditRecordInput {
  readonly actorId: string;
  readonly factDate?: string;
  readonly entityType: string;
  readonly entityId: string;
  readonly action: AuditAction;
  readonly before?: Record<string, unknown> | null;
  readonly after?: Record<string, unknown> | null;
  readonly reason?: string | null;
  readonly operationId?: string | null;
}

export interface AuditEntry {
  readonly id: string;
  readonly actorId: string;
  readonly factDate: string;
  readonly recordedAt: string;
  readonly entityType: string;
  readonly entityId: string;
  readonly action: AuditAction;
  readonly before: Record<string, unknown> | null;
  readonly after: Record<string, unknown> | null;
  readonly reason: string | null;
  readonly operationId: string | null;
}

export interface AuditTrailPort {
  record(input: AuditRecordInput): Promise<AuditEntry>;
  listByEntity(entityType: string, entityId: string): Promise<readonly AuditEntry[]>;
}

function sanitizeAuditSnapshot(
  snapshot: Record<string, unknown> | null | undefined,
): Record<string, unknown> | null {
  if (!snapshot) return null;
  return Object.fromEntries(Object.entries(snapshot)
    .filter(([key, value]) => value !== undefined && !SENSITIVE_AUDIT_KEYS.has(key.toLowerCase().replace(/[-_]/g, '')))
    .map(([key, value]) => [key, sanitizeAuditValue(value)]));
}

function sanitizeAuditValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitizeAuditValue);
  if (value !== null && typeof value === 'object') {
    return sanitizeAuditSnapshot(Object.fromEntries(Object.entries(value)));
  }
  return value;
}

function hasAuditEvidence(value: unknown): boolean {
  if (Array.isArray(value)) return value.length === 0 || value.some(hasAuditEvidence);
  if (value !== null && typeof value === 'object') return Object.values(value).some(hasAuditEvidence);
  return value === null || typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value);
}

function requireAuditSnapshot(snapshot: Record<string, unknown> | null | undefined) {
  const sanitized = sanitizeAuditSnapshot(snapshot);
  if (!sanitized || !hasAuditEvidence(sanitized)) throw new Error('Incomplete audit history');
  return sanitized;
}

export function validateAndBuildAuditEntry(
  input: AuditRecordInput,
  clock: () => Date = () => new Date(),
): AuditEntry {
  const now = clock();
  const factDate = input.factDate ?? currentBusinessDateInSaoPaulo(now);

  validateFactDate(factDate);

  const isCreation = input.action === 'CREATE';
  const reason = isCreation && input.reason == null ? null : requireChangeReason(input.reason);

  return {
    id: generateUuidV7(now.getTime()),
    actorId: input.actorId,
    factDate,
    recordedAt: now.toISOString(),
    entityType: input.entityType,
    entityId: input.entityId,
    action: input.action,
    before: isCreation ? sanitizeAuditSnapshot(input.before) : requireAuditSnapshot(input.before),
    after: requireAuditSnapshot(input.after),
    reason,
    operationId: input.operationId ?? null,
  };
}

export interface IdempotentExecutionRequest<T> {
  readonly secret?: string;
  readonly operationType: string;
  readonly actorId: string;
  readonly operationId: string;
  readonly payload: unknown;
  /** Exact previous serialization for replay only. New confirmations always use payload. */
  readonly legacyPayload?: unknown;
  readonly run: () => Promise<{ readonly statusCode: number; readonly body: T }>;
}

export interface IdempotentExecutionResult<T> {
  readonly statusCode: number;
  readonly body: T;
  readonly replayed: boolean;
}

export interface IdempotencyPort {
  execute<T>(request: IdempotentExecutionRequest<T>): Promise<IdempotentExecutionResult<T>>;
}

function canonicalizeValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => canonicalizeValue(item));
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const sortedKeys = Object.keys(record).sort();
    const normalized: Record<string, unknown> = {};
    for (const key of sortedKeys) {
      if (record[key] !== undefined) {
        normalized[key] = canonicalizeValue(record[key]);
      }
    }
    return normalized;
  }
  return value;
}

export function computePayloadDigest(payload: unknown): string {
  const canonicalJson = JSON.stringify(canonicalizeValue(payload ?? null));
  return createHash('sha256').update(canonicalJson).digest('hex');
}

export function matchesPayloadDigest(stored: string, current: string, legacyPayload?: unknown): boolean {
  return stored === current || (legacyPayload !== undefined && stored === computePayloadDigest(legacyPayload));
}

export function requireIdempotencyKey(headerValue: string | readonly string[] | undefined): string {
  const key = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  const trimmed = typeof key === 'string' ? key.trim() : '';
  if (!isUuidV4OrV7(trimmed)) {
    throw invalidRequestError(
      'O cabeçalho Idempotency-Key é obrigatório e deve ser um UUID v4 ou v7 válido.',
    );
  }
  return trimmed.toLowerCase();
}
