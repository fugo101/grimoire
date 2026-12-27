import { useSyncExternalStore } from "react";
import { getToday } from "@/lib/format";

/**
 * How much of a month there is to speak of. The current one is only the days
 * that have happened: dividing its spending by 31 on the 3rd would report an
 * average that is wrong by an order of magnitude, and its total is "so far",
 * up to `until` (`DD/MM`).
 */
export function monthSoFar(
  month: string,
  today: string
): { days: number; until: string | null } {
  if (today.startsWith(month)) {
    const [, mon, day] = today.split("-");
    return { days: Number(day), until: `${day}/${mon}` };
  }
  const [year, mon] = month.split("-").map(Number);
  return { days: new Date(year, mon, 0).getDate(), until: null };
}

const vietnamDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh",
});
const never = () => () => {};

/**
 * Today where the reader is. The server, and the hydration that has to match
 * it, both take the day in Vietnam; a browser elsewhere corrects it after.
 */
export function useToday(): string {
  return useSyncExternalStore(never, getToday, () =>
    vietnamDay.format(new Date())
  );
}
