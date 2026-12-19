/**
 * DevTrack V2 — plain-text rendering of the results report (Task 8).
 * Deterministic, ASCII bullets, wrapped to a fixed width; no colours, so it
 * works in any terminal and can be saved as a text file.
 */
import type { AreaResult, AssessmentReport, CareerOverview, CareerSection, PreferenceSummary, ReportLine } from '../contract/reportTypes.ts';

export const DEFAULT_REPORT_WIDTH = 78;

/** Wraps `text` to `width` columns, indenting every line by `indent` and continuation lines by `hang` more. */
export function wrapText(text: string, width: number, indent = '', hang = ''): string[] {
  const words = text.split(/\s+/).filter((w) => w !== '');
  const lines: string[] = [];
  let current = indent;
  let empty = true;
  for (const word of words) {
    const prefix = lines.length === 0 ? indent : indent + hang;
    if (!empty && current.length + 1 + word.length > width) {
      lines.push(current);
      current = indent + hang + word;
      continue;
    }
    current = empty ? prefix + word : `${current} ${word}`;
    empty = false;
  }
  if (!empty) lines.push(current);
  return lines;
}

class Writer {
  readonly lines: string[] = [];
  readonly width: number;
  // A plain field, not a parameter property, so Node can run this file with type stripping.
  constructor(width: number) {
    this.width = width;
  }
  heading(text: string): void {
    this.lines.push('', text.toUpperCase(), '-'.repeat(Math.min(text.length, this.width)));
  }
  paragraph(text: string, indent = ''): void {
    this.lines.push(...wrapText(text, this.width, indent));
  }
  bullet(text: string, indent = '  '): void {
    this.lines.push(...wrapText(`- ${text}`, this.width, indent, '  '));
  }
  numbered(n: number, text: string, indent = '  '): void {
    const label = `${n}. `;
    this.lines.push(...wrapText(`${label}${text}`, this.width, indent, ' '.repeat(label.length)));
  }
  blank(): void {
    this.lines.push('');
  }
}

function lineText(line: ReportLine): string {
  return `${line.name}: ${line.detail}`;
}

function preferences(w: Writer, summary: PreferenceSummary, labels: { toward: string; away: string }): void {
  const groups: Array<[string, readonly ReportLine[]]> = [
    [labels.toward, summary.leaningToward],
    [labels.away, summary.leaningAway],
    ['Mixed or in the middle', summary.mixedOrMiddle],
    ['No information', summary.noInformation],
  ];
  for (const [label, lines] of groups) {
    if (lines.length === 0) continue;
    w.paragraph(`${label}:`);
    for (const line of lines) w.bullet(lineText(line));
  }
}

function career(w: Writer, section: CareerSection): void {
  w.blank();
  w.paragraph(`* ${section.name}`);
  w.paragraph(section.description, '  ');
  w.paragraph(`(${section.distinction})`, '  ');
  for (const note of section.notes) w.paragraph(`Note: ${note}`, '  ');
  if (section.whyItAppears.length > 0) {
    w.paragraph('Why it appears:', '  ');
    for (const text of section.whyItAppears) w.bullet(text, '    ');
  }
  if (section.whatDiffers.length > 0) {
    w.paragraph('What differs:', '  ');
    for (const text of section.whatDiffers) w.bullet(text, '    ');
  }
  if (section.notAskedOrAnswered.length > 0) {
    w.paragraph('No information yet:', '  ');
    for (const text of section.notAskedOrAnswered) w.bullet(text, '    ');
  }
  w.paragraph(`Try this: ${section.tryThis}`, '  ');
}

function overview(w: Writer, entry: CareerOverview): void {
  w.blank();
  w.paragraph(`* ${entry.name} - ${entry.category}`);
  w.paragraph(entry.explanation, '  ');
  w.paragraph(entry.coverage, '  ');
  if (entry.fits.length > 0) w.paragraph(`Fits: ${entry.fits.join('; ')}.`, '  ');
  if (entry.differs.length > 0) w.paragraph(`Differs: ${entry.differs.join('; ')}.`, '  ');
  if (entry.noInformation.length > 0) w.paragraph(`No information yet: ${entry.noInformation.join('; ')}.`, '  ');
  if (entry.compareWith.length > 0) w.paragraph(`Easy to confuse with: ${entry.compareWith.join(', ')}.`, '  ');
  if (entry.calculation !== undefined) {
    w.paragraph(`Experimental calculation: ${entry.calculation.position}`, '  ');
    for (const line of entry.calculation.lines) w.bullet(line, '    ');
  }
}

function sentence(text: string): string {
  return text.endsWith('.') ? text : `${text}.`;
}

function areaValueLine(area: AreaResult): string {
  const value = area.value === undefined ? 'no result' : `${area.value} out of 100`;
  return `${area.name}: ${value}. ${area.calculation !== undefined ? `${sentence(area.calculation)} ` : ''}${area.coverage}`;
}

function calculatedAreas(w: Writer, areas: readonly AreaResult[]): void {
  w.paragraph('Calculated values (experimental), in a fixed order:');
  for (const area of areas) w.bullet(areaValueLine(area));
}

/** Renders the report as plain text. */
export function renderReportText(report: AssessmentReport, width = DEFAULT_REPORT_WIDTH): string {
  const w = new Writer(width);
  w.lines.push('='.repeat(width));
  w.paragraph('DevTrack - your technology career exploration results');
  w.lines.push('='.repeat(width));
  for (const text of report.notice) w.paragraph(text);
  w.blank();
  const s = report.summary;
  w.paragraph(`Questions: ${s.total}. Answered: ${s.answered}. Skipped: ${s.skipped}. Not answered: ${s.unanswered}.`);
  w.paragraph(s.statusText);

  w.heading('Directions to explore');
  if (report.careers.connected.length === 0 && report.careers.mixedSignals.length === 0) {
    w.paragraph('Your answers did not point toward the main interest area of any direction. This is common, and it is not a bad result: it may mean you have not found the right area yet.');
  }
  if (report.careers.connected.length > 0) {
    w.paragraph('Connected to interests you showed (listed in a fixed order, not best first):');
    for (const section of report.careers.connected) career(w, section);
  }
  if (report.careers.mixedSignals.length > 0) {
    w.blank();
    w.paragraph('Some answers fit and some do not:');
    for (const section of report.careers.mixedSignals) career(w, section);
  }
  if (report.careers.notConnected.length > 0) {
    w.blank();
    w.paragraph(`Your answers did not point toward the main interest area of: ${report.careers.notConnected.join(', ')}.`);
  }
  if (report.careers.insufficientEvidence.length > 0) {
    w.blank();
    w.paragraph(`Not enough answers to say anything about: ${report.careers.insufficientEvidence.join(', ')}.`);
  }

  if (report.comparison !== undefined) {
    const c = report.comparison;
    w.heading('Career comparison (experimental calculation)');
    w.paragraph(c.note);
    const list = (label: string, lines: readonly string[], empty: string) => {
      w.paragraph(`${label}:`);
      if (lines.length === 0) w.bullet(empty);
      for (const line of lines) w.bullet(line);
    };
    list('Leading exploratory directions', c.leading, 'None.');
    list('Closely related to a leading direction', c.relatedAlternatives, 'None.');
    list('Other possible directions', c.otherDirections, 'None.');
    list('Not enough answers to calculate', c.insufficientEvidence, 'None.');
    if (c.pairDifferences.length > 0) list('Calculated differences between directions that are easy to confuse', c.pairDifferences, 'None.');
  }

  if (report.related.length > 0) {
    w.heading('Directions that are easy to confuse');
    for (const section of report.related) {
      w.paragraph(`${section.title}:`);
      w.paragraph(section.statement, '  ');
      for (const detail of section.details) w.bullet(detail, '    ');
    }
  }

  w.heading(`All ${report.allCareers.length} career directions`);
  w.paragraph('Every direction is listed here in the same fixed order, whatever your answers. Each entry is a provisional description, not a recommendation.');
  for (const entry of report.allCareers) overview(w, entry);

  const experimental = report.mode === 'experimental_calculation';
  w.heading('What you might enjoy');
  preferences(w, report.interests, { toward: 'You said you would enjoy', away: 'You said you would not much enjoy' });
  if (experimental) calculatedAreas(w, report.areas.interests);
  w.heading('How you like to think');
  preferences(w, report.thinking, { toward: 'Sounds like you', away: 'Sounds less like you' });
  if (experimental) calculatedAreas(w, report.areas.thinking);
  w.heading('How you like to work');
  for (const line of report.work) w.bullet(lineText(line));
  if (experimental) {
    w.paragraph('Calculated values (experimental): 0 means fully toward the first description and 100 fully toward the second.');
    for (const area of report.areas.work) w.bullet(areaValueLine(area));
  }

  w.heading('Learning (shown separately)');
  if (report.learning.length === 0) w.paragraph('No learning questions were asked.');
  for (const line of report.learning) w.bullet(lineText(line));
  w.heading('What you have tried (shown separately)');
  if (report.experience.length === 0) w.paragraph('No experience questions were asked.');
  for (const line of report.experience) w.bullet(lineText(line));

  if (report.missingInformation.length > 0) {
    w.heading('Information we do not have');
    for (const text of report.missingInformation) w.bullet(text);
  }
  w.heading('Please keep in mind');
  for (const text of report.limitations) w.bullet(text);
  if (report.method !== undefined) {
    w.heading('How the numbers were calculated');
    report.method.forEach((text, i) => w.numbered(i + 1, text));
  }
  w.heading('Next steps');
  for (const text of report.nextSteps) w.bullet(text);
  w.blank();
  const p = report.provenance;
  const calcVersion = p.calculationRulesVersion !== undefined ? `, ${p.calculationRulesVersion}` : '';
  w.paragraph(`Reference: session ${p.sessionId}; form ${p.formId} v${p.formVersion}; bank ${p.bankSchemaVersion}; configuration ${p.configSchemaVersion}; rules ${p.evidenceRulesVersion}, ${p.explorationRulesVersion}, ${report.rulesVersion}${calcVersion}.`);
  return `${w.lines.join('\n')}\n`;
}
