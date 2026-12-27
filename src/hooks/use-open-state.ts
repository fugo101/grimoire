import { useState } from "react";

/**
 * State that starts over each time its sheet opens. Not when it closes: the
 * sheet still shows it while it slides away.
 */
export function useOpenState<T>(isOpen: boolean, initial: T) {
  const [value, setValue] = useState(initial);
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) setValue(initial);
  }
  return [value, setValue] as const;
}
