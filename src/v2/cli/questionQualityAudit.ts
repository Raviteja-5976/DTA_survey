/**
 * DevTrack V2 — print the read-only question-bank quality audit.
 *
 *   node src/v2/cli/questionQualityAudit.ts          (text report)
 *   node src/v2/cli/questionQualityAudit.ts --json   (full result as JSON)
 *
 * Reads the bank through its own builder; writes nothing. Exit code 1 if the
 * audit has integrity gaps (unknown IDs or screen candidates without a verdict).
 */
import { runQualityAudit, renderQualityAudit } from '../analysis/questionQualityAudit.ts';
import { createCareerConfig } from '../content/careerConfig.ts';
import { createSampleQuestionBank } from '../content/sampleQuestionBank.ts';

const invokedPath = process.argv[1]?.replace(/\\/g, '/') ?? '';
if (invokedPath.endsWith('/src/v2/cli/questionQualityAudit.ts')) {
  const result = runQualityAudit(createCareerConfig(), createSampleQuestionBank());
  process.stdout.write(process.argv.includes('--json') ? `${JSON.stringify(result, null, 2)}\n` : renderQualityAudit(result));
  if (result.auditGaps.length > 0 || result.uniqueIds !== result.total) process.exitCode = 1;
}
