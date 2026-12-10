import type {
  AssessmentSession,
  SessionProgress,
  SubmittedAnswer,
} from '../types/contract.ts';

/**
 * Error thrown when an optimistic concurrency version check fails during session persistence.
 */
export class SessionConflictError extends Error {
  public readonly sessionId: string;
  public readonly expectedVersion: number;
  public readonly actualVersion: number;

  constructor(sessionId: string, expectedVersion: number, actualVersion: number) {
    super(
      `SESSION_CONFLICT: Session '${sessionId}' expected version ${expectedVersion}, but store has version ${actualVersion}.`
    );
    this.name = 'SessionConflictError';
    this.sessionId = sessionId;
    this.expectedVersion = expectedVersion;
    this.actualVersion = actualVersion;
  }
}

/**
 * Error thrown when attempting to save/update a session that does not exist (including after deletion).
 */
export class SessionNotFoundError extends Error {
  public readonly sessionId: string;

  constructor(sessionId: string) {
    super(`SESSION_NOT_FOUND: Cannot save unknown or deleted session '${sessionId}'.`);
    this.name = 'SessionNotFoundError';
    this.sessionId = sessionId;
  }
}

/**
 * Error thrown when a session persistence operation receives a missing or invalid version number.
 */
export class InvalidSessionVersionError extends Error {
  public readonly sessionId: string;
  public readonly receivedVersion: unknown;

  constructor(sessionId: string, receivedVersion: unknown) {
    super(
      `INVALID_SESSION_VERSION: Session '${sessionId}' requires a positive integer version, received ${String(receivedVersion)}.`
    );
    this.name = 'InvalidSessionVersionError';
    this.sessionId = sessionId;
    this.receivedVersion = receivedVersion;
  }
}

function isValidSessionVersion(version: unknown): version is number {
  return typeof version === 'number' && Number.isInteger(version) && version >= 1;
}

/**
 * Persistence abstraction for assessment sessions.
 * Stage 1 defines an in-memory interface; future stages can swap in
 * file, Redis, or database-backed implementations without changing engine logic.
 */
export interface SessionStore {
  create(session: AssessmentSession): Promise<AssessmentSession>;
  getById(sessionId: string): Promise<AssessmentSession | null>;
  save(session: AssessmentSession): Promise<AssessmentSession>;
  delete(sessionId: string): Promise<boolean>;
}

/**
 * Stage 1 in-memory session store with optimistic version checking.
 * Intended for single-process local development, unit testing, and prototype runs.
 */
export class InMemorySessionStore implements SessionStore {
  private readonly sessions = new Map<string, AssessmentSession>();

  async create(session: AssessmentSession): Promise<AssessmentSession> {
    if (this.sessions.has(session.sessionId)) {
      const existing = this.sessions.get(session.sessionId)!;
      throw new SessionConflictError(session.sessionId, 0, existing.version ?? 1);
    }
    if (session.version !== undefined && !isValidSessionVersion(session.version)) {
      throw new InvalidSessionVersionError(session.sessionId, session.version);
    }
    const stored = structuredClone(session);
    stored.version = stored.version ?? 1;
    this.sessions.set(stored.sessionId, stored);
    return structuredClone(stored);
  }

  async getById(sessionId: string): Promise<AssessmentSession | null> {
    const found = this.sessions.get(sessionId);
    return found ? structuredClone(found) : null;
  }

  async save(session: AssessmentSession): Promise<AssessmentSession> {
    if (!isValidSessionVersion(session.version)) {
      throw new InvalidSessionVersionError(session.sessionId, session.version);
    }

    const existing = this.sessions.get(session.sessionId);
    if (!existing) {
      throw new SessionNotFoundError(session.sessionId);
    }

    const currentVersion = existing.version ?? 1;
    if (session.version !== currentVersion) {
      throw new SessionConflictError(session.sessionId, session.version, currentVersion);
    }

    const stored = structuredClone(session);
    stored.version = currentVersion + 1;
    this.sessions.set(stored.sessionId, stored);
    return structuredClone(stored);
  }

  async delete(sessionId: string): Promise<boolean> {
    return this.sessions.delete(sessionId);
  }
}

/**
 * Helper signature for computing progress from a session snapshot.
 */
export type ProgressCalculator = (session: AssessmentSession, answers: SubmittedAnswer[]) => SessionProgress;
