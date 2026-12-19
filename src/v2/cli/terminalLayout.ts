/**
 * DevTrack V2 — terminal layout detection for the V2 command-line tools.
 *
 * Width: an interactive terminal reports its column count (Windows Terminal, PowerShell, cmd, Unix
 * terminals); output that is piped or redirected to a file has none, so fixed defaults are used and the
 * text stays identical from run to run.
 * Colour: bold headings only, and only on an interactive terminal, unless NO_COLOR is set or TERM is
 * "dumb" (https://no-color.org). Everything stays readable without colour; nothing relies on it.
 * No dependencies.
 */
export interface TerminalLayout {
  /** Columns available, or undefined when the output is not an interactive terminal. */
  readonly columns: number | undefined;
  readonly color: boolean;
}

export interface OutputStreamLike {
  readonly isTTY?: boolean;
  readonly columns?: number;
}

export function detectLayout(stream: OutputStreamLike, env: Readonly<Record<string, string | undefined>> = process.env): TerminalLayout {
  const tty = stream.isTTY === true;
  const columns = tty && typeof stream.columns === 'number' && stream.columns > 0 ? stream.columns : undefined;
  const color = tty && env.NO_COLOR === undefined && env.TERM !== 'dumb';
  return Object.freeze({ columns, color });
}

/** Width for student-facing text: the terminal width (one column spare), kept between 50 and 100 for readability. */
export function readingWidth(layout: TerminalLayout, fallback: number): number {
  return layout.columns === undefined ? fallback : Math.max(50, Math.min(100, layout.columns - 1));
}

/** Width for developer diagnostics: the full terminal width (one column spare), at least 60. */
export function diagnosticWidth(layout: TerminalLayout): number | undefined {
  return layout.columns === undefined ? undefined : Math.max(60, layout.columns - 1);
}
