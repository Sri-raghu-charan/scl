export const SCHOOL_TIMEZONE = "Asia/Kolkata";

export function formatIstDate(
  input: Date | string,
  locale: "en" | "te" = "en",
): string {
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid date passed to formatIstDate");
  }
  const intlLocale = locale === "te" ? "te-IN" : "en-IN";
  return new Intl.DateTimeFormat(intlLocale, {
    timeZone: SCHOOL_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatIstDateTime(
  input: Date | string,
  locale: "en" | "te" = "en",
): string {
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid date passed to formatIstDateTime");
  }
  const intlLocale = locale === "te" ? "te-IN" : "en-IN";
  return new Intl.DateTimeFormat(intlLocale, {
    timeZone: SCHOOL_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export function todayIstIsoDate(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: SCHOOL_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}
