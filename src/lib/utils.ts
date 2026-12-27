import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * Our own names in the theme (app.css). Unknown to tailwind-merge, `text-small`
 * would pass for a colour and be dropped beside `text-brand`.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["small"],
      spacing: ["hit", "gap", "inset", "gutter"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
