import { useState } from "react";

/**
 * The last value that was not `null`, so a sheet opened for a value still has
 * its content while it slides away.
 */
export function useLast<T>(value: T | null): T | null {
  const [last, setLast] = useState(value);
  if (value !== null && value !== last) setLast(value);
  return value ?? last;
}
