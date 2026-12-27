export type Granularity = "day" | "week" | "month" | "year";

function getISOWeekNumber(date: Date): number {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  );
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

function getISOWeekYear(date: Date): number {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  );
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  return d.getUTCFullYear();
}

export function getGroupKey(dateStr: string, granularity: Granularity): string {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";

  switch (granularity) {
    case "day":
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    case "week": {
      const week = getISOWeekNumber(d);
      const year = getISOWeekYear(d);
      return `${year}-W${String(week).padStart(2, "0")}`;
    }
    case "month":
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    case "year":
      return `${d.getFullYear()}`;
  }
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** One day, week, month or year of the ledger; `start` and `end` inclusive. */
export type Period = { key: string; start: string; end: string; total: number };

function isoDay(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/**
 * The days a chart of these rows covers: the filter's months, no earlier than
 * the ledger begins and no later than today, so an empty period on the chart
 * always means "nothing was spent" and never "not yet". A row dated in the
 * future moves the end out to it.
 */
export function chartSpan(
  rows: { date: string }[],
  {
    fromMonth,
    toMonth,
    firstMonth,
    today,
  }: {
    fromMonth?: string;
    toMonth?: string;
    firstMonth: string | null;
    /** `YYYY-MM-DD`. */
    today: string;
  }
): { start: string; end: string } {
  let end = today;
  for (const row of rows) {
    const day = row.date.slice(0, 10);
    if (day > end) end = day;
  }
  if (toMonth) {
    const [year, month] = toMonth.split("-").map(Number);
    const last = isoDay(new Date(year, month, 0));
    if (last < end) end = last;
  }
  const first = firstMonth ?? end.slice(0, 7);
  const startMonth = fromMonth && fromMonth > first ? fromMonth : first;
  const start = `${startMonth}-01`;
  return { start: start > end ? `${end.slice(0, 7)}-01` : start, end };
}

/**
 * Totals for every calendar period from `start` to `end`, the empty ones
 * included, so equal widths on the chart are equal lengths of time. The first
 * and last are clipped to the span.
 */
export function calendarPeriods(
  rows: { amount: number; date: string }[],
  granularity: Granularity,
  { start, end }: { start: string; end: string }
): Period[] {
  const periods = new Map<string, Period>();
  // Noon, so no time zone's clock change can skip or repeat a day.
  const cursor = new Date(`${start}T12:00`);
  for (let day = start; day <= end; day = isoDay(cursor)) {
    const key = getGroupKey(`${day}T12:00`, granularity);
    const period = periods.get(key);
    if (period) period.end = day;
    else periods.set(key, { key, start: day, end: day, total: 0 });
    cursor.setDate(cursor.getDate() + 1);
  }
  for (const row of rows) {
    const period = periods.get(getGroupKey(row.date, granularity));
    if (period) period.total += row.amount;
  }
  return [...periods.values()];
}
