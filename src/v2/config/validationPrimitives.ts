/**
 * Small, dependency-free helpers shared by V2 validators.
 *
 * The Task 1 configuration validator keeps private copies of a few similar
 * helpers. It shares the helpers that decide which fields count (hasOwn,
 * hasOwnIndex), how input text appears in issues (describeValue, quoteList,
 * joinPath) and how input is copied before validation (copyData), so that all
 * validators behave the same in those respects.
 */

export type UnknownRecord = Record<string, unknown>;

/*
 * The patterns in this module are deliberately not exported. Object.freeze
 * cannot protect a RegExp: its legacy compile() method replaces the pattern in
 * place even on a frozen object. Keeping them private means no other module can
 * change which IDs, dates or timestamps the validators accept.
 */
const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * True only for a real calendar date written as YYYY-MM-DD (Gregorian rules,
 * including leap years). "2025-02-30" and "2025-13-01" are rejected.
 */
export function isValidCalendarDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;
  const daysInMonth = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= (daysInMonth[month - 1] ?? 0);
}

/** UTC timestamp as produced by Date.prototype.toISOString(), milliseconds optional. */
const UTC_TIMESTAMP_PATTERN = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{3})?Z$/;

/**
 * True only for a real UTC instant written as "YYYY-MM-DDTHH:MM:SSZ" or
 * "YYYY-MM-DDTHH:MM:SS.sssZ": a valid calendar date, hours 00–23, minutes and
 * seconds 00–59. Local times and offsets such as "+05:30" are rejected.
 */
export function isValidUtcTimestamp(value: string): boolean {
  const match = UTC_TIMESTAMP_PATTERN.exec(value);
  if (match === null) return false;
  const [, date = '', hours, minutes, seconds] = match;
  return isValidCalendarDate(date) && Number(hours) <= 23 && Number(minutes) <= 59 && Number(seconds) <= 59;
}

/** Issue codes every validator using these helpers must support. */
export type BaseIssueCode = 'MISSING_FIELD' | 'INVALID_TYPE' | 'INVALID_ID' | 'INVALID_ENUM_VALUE';

export interface IssueSink {
  add(code: BaseIssueCode, path: string, message: string): void;
}

export class IssueCollector<Code extends string> {
  readonly issues: Array<{ code: Code; path: string; message: string }> = [];

  add(code: Code, path: string, message: string): void {
    this.issues.push({ code, path, message });
  }
}
// Frozen so that no importing module can replace or remove `add` and thereby
// silence every validator that collects its issues with this class.
Object.freeze(IssueCollector.prototype);

export function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function hasOwn(record: UnknownRecord, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, key);
}

/** False for a gap in a sparse array, which a plain read would fill from Array.prototype. */
export function hasOwnIndex(array: readonly unknown[], index: number): boolean {
  return Object.prototype.hasOwnProperty.call(array, index);
}

export function describeType(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

/**
 * Longest string shown verbatim in an issue message or path. Display only:
 * validity checks always use the full value. Keeps messages readable and
 * bounded when untrusted input contains very long strings.
 */
export const MAX_DESCRIBED_STRING_LENGTH = 80;

/*
 * Characters that JSON.stringify leaves unescaped but that can change what a
 * terminal or text view shows: DEL and the C1 controls (U+0080 to U+009F,
 * which include a one-character introducer for terminal escape sequences),
 * format characters (Unicode category Cf: zero-width characters, the
 * bidirectional embeddings, overrides and isolates, the byte order mark and
 * invisible tag characters) and the line and paragraph separators. C0 controls
 * such as ESC and newline are matched too, but JSON.stringify escapes them first.
 */
const DISPLAY_UNSAFE_PATTERN = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;

/** A JSON string literal for `text`, with every display-unsafe character also written as an escape. */
function quoteForDisplay(text: string): string {
  return JSON.stringify(text).replace(DISPLAY_UNSAFE_PATTERN, (character) => {
    let escaped = '';
    for (let i = 0; i < character.length; i += 1) {
      escaped += `\\u${character.charCodeAt(i).toString(16).padStart(4, '0')}`;
    }
    return escaped;
  });
}

/**
 * Describes a value for an issue message. A string appears as a quoted,
 * escaped JSON string literal of at most MAX_DESCRIBED_STRING_LENGTH characters
 * (longer strings are cut and their length is given), so input text cannot
 * send terminal escape sequences, start a new line, reorder or hide text, or
 * make a message unbounded. Printable text, including non-ASCII letters, is
 * shown as it is. Safe for any input, including bigint, circular objects and
 * very long strings.
 */
export function describeValue(value: unknown): string {
  if (typeof value === 'string') {
    if (value.length <= MAX_DESCRIBED_STRING_LENGTH) return quoteForDisplay(value);
    return `${quoteForDisplay(value.slice(0, MAX_DESCRIBED_STRING_LENGTH))}… (${value.length} characters)`;
  }
  if (value === null || (typeof value !== 'object' && typeof value !== 'function')) {
    return String(value);
  }
  return `[${describeType(value)}]`;
}

/** Lists values for an issue message, each written by describeValue. */
export function quoteList(values: readonly string[]): string {
  return values.map((v) => describeValue(v)).join(', ');
}

/** Field names that appear unchanged in issue paths. */
const PLAIN_FIELD_NAME_PATTERN = /^[A-Za-z0-9_$-]+$/;

/**
 * The issue path of field `name` inside the object at `path`. An ordinary name
 * (letters, digits, "_", "-" or "$", at most MAX_DESCRIBED_STRING_LENGTH
 * characters) gives `path.name`, as before. Any other name, such as an empty
 * name, a very long one, or one with dots, spaces, brackets, quotes or control
 * characters, gives `path["name"]` written by describeValue, so the path stays
 * bounded, cannot alter the terminal and cannot pose as a nested field.
 */
export function joinPath(path: string, name: string): string {
  return name.length <= MAX_DESCRIBED_STRING_LENGTH && PLAIN_FIELD_NAME_PATTERN.test(name)
    ? `${path}.${name}`
    : `${path}[${describeValue(name)}]`;
}

/** A copy made by copyData. */
export interface DataCopy {
  /** The copied value. */
  readonly value: unknown;
  /**
   * Freezes every array and object of the copy, at every depth. Values the copy
   * shares with the input (functions) are left alone, so no caller object is
   * ever frozen.
   */
  freeze(): void;
}

/** True when `key` names an element of an array of length `length`. */
function isArrayIndexKey(key: string, length: number): boolean {
  const index = Number(key);
  return Number.isInteger(index) && index >= 0 && index < length && String(index) === key;
}

/**
 * Copies input data, so that a validator can check the copy and return exactly
 * what it checked. The copy holds what JSON.stringify would see:
 * - each array becomes a new array of the same length holding its elements;
 *   gaps stay gaps, and other array properties are left out;
 * - each other object becomes a new plain object holding its own enumerable
 *   string-keyed properties; inherited, non-enumerable and symbol-keyed
 *   properties are left out, and a "__proto__" key is copied as an ordinary
 *   field, never as a prototype;
 * - each property is read exactly once, so a getter runs once and only the
 *   value it returned is copied;
 * - shared and circular references are kept;
 * - all other values (strings, numbers, booleans, null, undefined, BigInt,
 *   symbols and functions) are kept as they are.
 * The input is never changed. Works without recursion, so deeply nested input
 * cannot overflow the stack. An exception thrown while reading the input, for
 * example by a getter or a proxy, propagates unchanged.
 */
export function copyData(input: unknown): DataCopy {
  const copies = new Map<object, UnknownRecord | unknown[]>();
  const pending: Array<readonly [source: object, target: UnknownRecord | unknown[]]> = [];

  const copyOf = (value: unknown): unknown => {
    if (typeof value !== 'object' || value === null) return value;
    const existing = copies.get(value);
    if (existing !== undefined) return existing;
    const target: UnknownRecord | unknown[] = Array.isArray(value) ? new Array<unknown>(value.length) : {};
    copies.set(value, target);
    pending.push([value, target]);
    return target;
  };

  const value = copyOf(input);
  for (let next = pending.pop(); next !== undefined; next = pending.pop()) {
    const [source, target] = next;
    const isArray = Array.isArray(target);
    for (const key of Object.keys(source)) {
      if (isArray && !isArrayIndexKey(key, target.length)) continue;
      const copied = copyOf((source as UnknownRecord)[key]);
      if (key === '__proto__') {
        Object.defineProperty(target, key, { value: copied, writable: true, enumerable: true, configurable: true });
      } else {
        (target as UnknownRecord)[key] = copied;
      }
    }
  }

  const created = [...copies.values()];
  copies.clear();
  return Object.freeze({
    value,
    freeze(): void {
      for (const target of created) Object.freeze(target);
    },
  });
}

export function readString(
  record: UnknownRecord,
  key: string,
  path: string,
  issues: IssueSink
): string | undefined {
  const fieldPath = `${path}.${key}`;
  if (!hasOwn(record, key) || record[key] === undefined) {
    issues.add('MISSING_FIELD', fieldPath, `Missing required field "${key}". Add a non-empty string.`);
    return undefined;
  }
  const value = record[key];
  if (typeof value !== 'string' || value.trim() === '') {
    issues.add('INVALID_TYPE', fieldPath, `Field "${key}" must be a non-empty string (found ${describeType(value)}).`);
    return undefined;
  }
  return value;
}

export function readId(
  record: UnknownRecord,
  path: string,
  issues: IssueSink,
  key = 'id'
): string | undefined {
  const id = readString(record, key, path, issues);
  if (id === undefined) return undefined;
  if (!ID_PATTERN.test(id)) {
    issues.add(
      'INVALID_ID',
      `${path}.${key}`,
      `ID ${describeValue(id)} is invalid. Use letters, digits, "_" or "-", starting with a letter or digit.`
    );
    return undefined;
  }
  return id;
}

export function readEnum<T extends string>(
  record: UnknownRecord,
  key: string,
  path: string,
  allowed: readonly T[],
  issues: IssueSink
): T | undefined {
  const fieldPath = `${path}.${key}`;
  if (!hasOwn(record, key) || record[key] === undefined) {
    issues.add('MISSING_FIELD', fieldPath, `Missing required field "${key}". Use one of ${quoteList(allowed)}.`);
    return undefined;
  }
  const value = record[key];
  if (typeof value !== 'string' || !(allowed as readonly string[]).includes(value)) {
    issues.add(
      'INVALID_ENUM_VALUE',
      fieldPath,
      `Field "${key}" has invalid value ${describeValue(value)}. Use one of ${quoteList(allowed)}.`
    );
    return undefined;
  }
  return value as T;
}

export function readRecord(
  record: UnknownRecord,
  key: string,
  path: string,
  issues: IssueSink
): UnknownRecord | undefined {
  const fieldPath = `${path}.${key}`;
  if (!hasOwn(record, key) || record[key] === undefined) {
    issues.add('MISSING_FIELD', fieldPath, `Missing required field "${key}". Add an object.`);
    return undefined;
  }
  const value = record[key];
  if (!isRecord(value)) {
    issues.add('INVALID_TYPE', fieldPath, `"${key}" must be an object (found ${describeType(value)}).`);
    return undefined;
  }
  return value;
}
