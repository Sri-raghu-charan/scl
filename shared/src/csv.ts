const FORMULA_TRIGGER_RE = /^[=+\-@\t\r]/;

/**
 * Neutralizes CSV formula injection (OWASP) by prefixing dangerous leading chars with `'`.
 */
export function sanitizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const neutralized = FORMULA_TRIGGER_RE.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replaceAll('"', '""')}"`;
  }
  return neutralized;
}

export function serializeCsvRow(values: ReadonlyArray<unknown>): string {
  return values.map((v) => sanitizeCsvCell(v)).join(",");
}

export function stripFormulaPrefix(value: string): string {
  return value.startsWith("'") && FORMULA_TRIGGER_RE.test(value.slice(1))
    ? value.slice(1)
    : value;
}
