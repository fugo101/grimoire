/**
 * How much of a month there is to speak of. The current one is only the days
 * that have happened: dividing its spending by 31 on the 3rd would report an
 * average that is wrong by an order of magnitude, and its total is "so far",
 * up to `until` (`DD/MM`), unless something is already entered past today.
 */
export function monthSoFar(
  month: string,
  today: string,
  /** The day of the latest payment in the month. */
  lastDay: string | null
): { days: number; until: string | null } {
  if (today.startsWith(month)) {
    const [, mon, day] = today.split("-");
    return {
      days: Number(day),
      until: lastDay && lastDay > today ? null : `${day}/${mon}`,
    };
  }
  const [year, mon] = month.split("-").map(Number);
  return { days: new Date(year, mon, 0).getDate(), until: null };
}
