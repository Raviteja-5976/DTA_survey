/**
 * DevTrack V2 — generate expert review sheets from the repository (read-only).
 *
 *   node src/v2/cli/reviewSheets.ts questions          (Markdown question sheet, all authored questions)
 *   node src/v2/cli/reviewSheets.ts questions --csv    (same rows as CSV for a spreadsheet)
 *   node src/v2/cli/reviewSheets.ts profiles           (career profile sheet)
 *
 * Writes to stdout only. Decision columns are always empty.
 */
import { loadSheetInputs, renderCareerProfileSheet, renderQuestionSheet } from '../analysis/reviewSheets.ts';
import { createCareerConfig } from '../content/careerConfig.ts';
import { createSampleQuestionBank } from '../content/sampleQuestionBank.ts';

const invokedPath = process.argv[1]?.replace(/\\/g, '/') ?? '';
if (invokedPath.endsWith('/src/v2/cli/reviewSheets.ts')) {
  const argv = process.argv.slice(2);
  const inputs = loadSheetInputs(createCareerConfig(), createSampleQuestionBank());
  if (argv[0] === 'questions') process.stdout.write(renderQuestionSheet(inputs, argv.includes('--csv') ? 'csv' : 'markdown'));
  else if (argv[0] === 'profiles') process.stdout.write(renderCareerProfileSheet(inputs));
  else {
    process.stderr.write('Usage: node src/v2/cli/reviewSheets.ts questions [--csv] | profiles\n');
    process.exitCode = 2;
  }
}
