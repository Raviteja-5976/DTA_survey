/**
 * DevTrack V2 — print the 320-slot master bank coverage report.
 *
 *   node src/v2/cli/masterBank.ts
 */
import { buildItemModel } from '../adaptive/items.ts';
import { analyseMasterBank, renderMasterBankCoverage } from '../adaptive/masterBank.ts';
import { createCareerConfig } from '../content/careerConfig.ts';
import { createSampleQuestionBank } from '../content/sampleQuestionBank.ts';

const invokedPath = process.argv[1]?.replace(/\\/g, '/') ?? '';
if (invokedPath.endsWith('/src/v2/cli/masterBank.ts')) {
  const built = buildItemModel(createCareerConfig(), createSampleQuestionBank());
  if (!built.ok) {
    process.stderr.write(`${built.message}\n`);
    process.exitCode = 1;
  } else {
    process.stdout.write(renderMasterBankCoverage(analyseMasterBank(built.model)));
  }
}
