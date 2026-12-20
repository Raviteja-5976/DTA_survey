/**
 * DevTrack V2 — the review ledger: every review record that has been accepted into a question's
 * history, by question, record ID and SHA-256 of the record (reviewRecordHash).
 *
 * EMPTY: no review has taken place. Nothing may be added here except a real review record, at the
 * same time as that record is added to the question bank, by someone allowed to change the bank.
 *
 * Why it exists: a review history stored only in the bank could lose a record (for example a
 * dissenting review) without trace. The release gate compares every question's history with this
 * ledger. A ledger record missing from the history, a history record missing from the ledger, or a
 * record that differs from its ledger copy all block the question. Deleting a record therefore needs
 * a visible change to two files, which code review can catch. This is governance support, not
 * cryptographic proof: someone who can edit both files can still edit both.
 */
import type { ReviewLedgerEntry } from './reviewIntegrity.ts';

export const REVIEW_LEDGER: readonly ReviewLedgerEntry[] = Object.freeze([]);
