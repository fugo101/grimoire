import { useSyncExternalStore } from "react";
import { getToday } from "@/lib/format";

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
