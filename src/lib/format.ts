/** Small presentation-only formatting helpers. */

const DATE_FORMATTER = new Intl.DateTimeFormat("en", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

/** Formats an ISO timestamp as a concise UTC date, falling back safely. */
export function formatDate(isoTimestamp: string): string {
  const timestamp = Date.parse(isoTimestamp);
  if (Number.isNaN(timestamp)) return "Unknown date";
  return DATE_FORMATTER.format(new Date(timestamp));
}

/** Formats a count with locale-aware separators. */
export function formatCount(value: number): string {
  return new Intl.NumberFormat("en").format(value);
}
