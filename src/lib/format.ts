/**
 * Every function here takes the locale as a parameter rather than reading it,
 * so it stays callable from tests and from the server. Components get them
 * pre-bound through `useFormatters()`, which supplies the active locale and the
 * catalog's words.
 *
 * The locale only changes how an amount is *written* — grouping, the decimal
 * separator. Every amount is VND whatever the UI language (see CONTEXT.md), so
 * the ₫ is never the locale's to change.
 */
const groupingCache = new Map<string, Intl.NumberFormat>();

function grouping(locale: string): Intl.NumberFormat {
  let format = groupingCache.get(locale);
  if (!format) {
    format = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
    groupingCache.set(locale, format);
  }
  return format;
}

/** The current month as `YYYY-MM`, the key every month-scoped view is built on. */
export function getCurrentMonth(): string {
  return getToday().slice(0, 7);
}

/** Today as `YYYY-MM-DD`. On the server that is the day in Vietnam. */
export function getToday(): string {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${mm}-${dd}`;
}

/** Shift a `YYYY-MM` key by whole months. Negative goes backwards. */
export function addMonths(month: string, delta: number): string {
  const [year, mon] = month.split("-").map(Number);
  const d = new Date(year, mon - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Vietnamese grouping for "vi": 1.234.567 ₫, not the 1,234,567 ₫ this shipped
 * with. `toLocaleString("en-US")` was a migration leftover and read as foreign
 * in an otherwise entirely Vietnamese UI.
 *
 * Negative amounts render as −1.234 ₫ with a real minus sign rather than a
 * hyphen, so they line up with digits instead of sitting half a pixel high.
 * The space before the ₫ never breaks, so running text cannot split an amount.
 */
export function formatVND(amount: number, locale: string): string {
  const value = Number(amount);
  if (!Number.isFinite(value)) return "0\u00a0₫";
  const sign = value < 0 ? "−" : "";
  return `${sign}${grouping(locale).format(Math.abs(value))}\u00a0₫`;
}

/**
 * A share of a whole as a percentage: whole numbers, or one decimal in a long
 * list (`fine`), where several small shares would otherwise all read alike.
 * Near either end two decimals are kept, and the ends themselves are said
 * rather than rounded away: something that is there is never "0%", and
 * something that is not everything is never "100%". Shown shares therefore need
 * not add up to 100.
 */
export function formatShare(
  share: number,
  locale: string,
  { fine = false } = {}
): string {
  const percent = 100 * share;
  const write = (value: number, digits: number) =>
    `${new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value)}%`;
  if (percent > 0 && percent < 0.01) return `<${write(0.01, 2)}`;
  if (percent > 99.99 && percent < 100) return `>${write(99.99, 2)}`;
  return write(percent, percent < 1 || percent > 98 ? 2 : fine ? 1 : 0);
}

/** The day of the latest of some payments, as `YYYY-MM-DD`. */
export function latestDay(rows: readonly { date: string }[]): string | null {
  let latest: string | null = null;
  for (const { date } of rows) if (!latest || date > latest) latest = date;
  return latest && latest.slice(0, 10);
}

/** `2026-12` as `12/2026`, wherever a month is a label and not a heading. */
export function formatMonth(month: string): string {
  return month.split("-").reverse().join("/");
}

/** `2026-12-07` (or a full timestamp) as `07/12/2026`. */
export function formatDay(isoDay: string): string {
  return isoDay.slice(0, 10).split("-").reverse().join("/");
}

/**
 * `2026-07` -> `Tháng 7 / 2026`, the heading for every month-scoped view. The
 * words come from the catalog through `label`; this only splits the key, so the
 * month arrives without its leading zero and the year as written — both as
 * strings, so an ICU `{year}` is never grouped into "2.026".
 */
export function formatMonthLabel(
  month: string,
  label: (month: string, year: string) => string
): string {
  const [year, mon] = month.split("-");
  if (!year || !mon) return month;
  return label(String(Number(mon)), year);
}

/**
 * Today / yesterday / `15/07`, for transaction rows where the year is almost
 * always the current one and repeating it is noise. Compares calendar days
 * rather than elapsed hours, so 23:30 yesterday reads as yesterday. The two
 * words come from the catalog through `words`.
 */
export function formatRelativeDay(
  isoString: string,
  words: { today: string; yesterday: string },
  now = new Date()
): string {
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return isoString;

  const startOfDay = (x: Date) =>
    new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const dayDelta = Math.round(
    (startOfDay(now) - startOfDay(d)) / (24 * 60 * 60 * 1000)
  );

  if (dayDelta === 0) return words.today;
  if (dayDelta === 1) return words.yesterday;

  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return d.getFullYear() === now.getFullYear()
    ? `${dd}/${mm}`
    : `${dd}/${mm}/${d.getFullYear()}`;
}

/** `08:30`, paired with formatRelativeDay in list rows. */
export function formatTime(isoString: string): string {
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return "";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

const vietnamClock = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh",
  dateStyle: "short",
  timeStyle: "short",
  hourCycle: "h23",
});

/**
 * When a row was entered, in Vietnam's time like the payment's own: SQLite
 * keeps `created_at` in UTC, as `2026-12-07 01:30:00`. `day` is `YYYY-MM-DD`.
 */
export function entryTime(
  createdAt: string
): { day: string; time: string } | null {
  const at = new Date(`${createdAt.slice(0, 19).replace(" ", "T")}Z`);
  if (isNaN(at.getTime())) return null;
  const [day, time] = vietnamClock.format(at).split(", ");
  return { day, time };
}
