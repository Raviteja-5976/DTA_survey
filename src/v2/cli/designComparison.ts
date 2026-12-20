/**
 * DevTrack V2 — T4 adaptive design comparison (SYNTHETIC, analysis only).
 *
 *   node src/v2/cli/designComparison.ts              (20 runs per profile per variant)
 *   node src/v2/cli/designComparison.ts --runs 40
 *
 * Prints Markdown tables. Synthetic respondents only; production policy unchanged.
 */
import { buildItemModel } from '../adaptive/items.ts';
import { compareDesigns, renderDesignComparison } from '../analysis/designComparison.ts';
import { createCareerConfig } from '../content/careerConfig.ts';
import { createSampleQuestionBank } from '../content/sampleQuestionBank.ts';

const invokedPath = process.argv[1]?.replace(/\\/g, '/') ?? '';
if (invokedPath.endsWith('/src/v2/cli/designComparison.ts')) {
  const argv = process.argv.slice(2);
  const runsArg = argv.includes('--runs') ? Number(argv[argv.indexOf('--runs') + 1]) : 20;
  const runs = Number.isInteger(runsArg) && runsArg > 1 && runsArg <= 200 ? runsArg : 20;
  const built = buildItemModel(createCareerConfig(), createSampleQuestionBank());
  if (!built.ok) {
    process.stderr.write(`${built.message}\n`);
    process.exitCode = 1;
  } else {
    process.stdout.write(renderDesignComparison(compareDesigns(built.model, runs), runs));
  }
}
