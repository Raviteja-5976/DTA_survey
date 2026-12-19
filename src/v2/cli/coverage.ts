/**
 * DevTrack V2 — prints the question-bank coverage report for the sample bank
 * and its sample forms, calculated from the actual data.
 *
 *   node src/v2/cli/coverage.ts
 *
 * Read-only: it writes nothing to disk.
 */
import { analyseFormCoverage, analyseQuestionBank, renderBankCoverageReport } from '../analysis/bankCoverage.ts';
import { createAssessmentForm } from '../config/formValidator.ts';
import { validateQuestionBank } from '../config/questionBankValidator.ts';
import { assertValidV2Config } from '../config/validator.ts';
import { createCareerConfig } from '../content/careerConfig.ts';
import { createSampleFormRequest, SAMPLE_FORM_KINDS } from '../content/sampleForms.ts';
import { createSampleQuestionBank } from '../content/sampleQuestionBank.ts';
import type { FormCoverage } from '../analysis/bankCoverage.ts';

/** The coverage report for the sample bank and every sample form, as text. */
export function sampleCoverageText(): string {
  const config = assertValidV2Config(createCareerConfig());
  const report = analyseQuestionBank(config, createSampleQuestionBank());
  const bank = validateQuestionBank(createSampleQuestionBank(), config);
  const forms: FormCoverage[] = [];
  if (bank.ok) {
    for (const kind of SAMPLE_FORM_KINDS) {
      const form = createAssessmentForm(createSampleFormRequest(kind), config, bank.bank);
      if (form.ok) forms.push(analyseFormCoverage(form.form, bank.bank, config));
    }
  }
  return renderBankCoverageReport(report, forms);
}

const invokedPath = (process.argv[1] ?? '').split('\\').join('/');
if (invokedPath.endsWith('/src/v2/cli/coverage.ts')) process.stdout.write(sampleCoverageText());
