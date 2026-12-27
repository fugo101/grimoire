import { Fragment } from "react";
import { markDrawing, markTone } from "@/lib/purpose-marks";
import { cn } from "@/lib/utils";

/** `count` copies of one petal, turned evenly about the centre. */
const wheel = (count: number, petal: string, angle = 0) =>
  Array.from({ length: count }, (_, i) => (
    <path
      key={i}
      d={petal}
      fillRule="evenodd"
      transform={`rotate(${angle + (i * 360) / count})`}
    />
  ));

/**
 * One drawing per mark, in a 32-unit box centred on the origin and filled with
 * `currentColor`. Append, never reorder: a drawing's position is what ties it
 * to a Purpose. `MARK_COUNT` is the length of this list.
 */
export const FLOWERS: React.ReactNode[] = [
  wheel(3, "M0-2Q-11-10 0-15Q11-10 0-2M0-5Q4-9 0-12Q-4-9 0-5"),
  wheel(4, "M0-2C-11-6-6-17 0-13C6-17 11-6 0-2M0-5Q5-10 0-11Q-5-10 0-5"),
  wheel(5, "M-1-3Q-7-13 3-14Q1-8 4-6L1-3Z"),
  wheel(4, "M0-2C-12-11-4-17 0-12C4-17 12-11 0-2", 45),
  <path d="M0-14Q-9-4 0 6Q9-4 0-14M-13-8Q-12 6-1 9Q-7 3-7-4ZM13-8Q12 6 1 9Q7 3 7-4ZM-15 2Q-10 15 0 11Q-8 10-15 2M15 2Q10 15 0 11Q8 10 15 2" />,
  <path d="M-10-13L-5-8L0-14L5-8L10-13Q11 1 1 2V9Q4 4 12 3Q10 14 0 14Q-10 14-12 3Q-4 4-1 9V2Q-11 1-10-13" />,
  <>
    {wheel(10, "M0-15L2.2-7L0-5L-2.2-7Z")}
    <circle r="3.8" />
  </>,
  <path d="M-1 14V6Q-11 6-12-4Q-4-4-1 2V-3Q-9-9 0-15Q9-9 1-3V2Q4-4 12-4Q11 6 1 6V14Z" />,
  <>
    {wheel(6, "M0-5C-5-6-4-14 0-14S5-6 0-5")}
    <circle r="3" />
  </>,
  <path d="M-14 6C-6 0-11-10-2-11V-14H2V-11C11-10 6 0 14 6L7 10L0 6L-7 10ZM-3 10Q0 7 3 10Q0 18-3 10" />,
  <path
    d="M0-14Q-3-7-11-9Q-7-3-13 3Q-5 2 0 13Q5 2 13 3Q7-3 11-9Q3-7 0-14M-4-1a4 4 0 1 0 8 0a4 4 0 1 0-8 0"
    fillRule="evenodd"
  />,
  wheel(6, "M0-15Q-6-8 0-2Q6-8 0-15"),
  <>
    {wheel(4, "M-1-4Q-11-6-6-13Q1-16 0-5Z")}
    <circle r="2.4" />
  </>,
  <>
    {wheel(3, "M0-1C-2-15-15-9-13-1Q-5-5 0-1", 30)}
    <circle r="2" />
  </>,
  <path d="M0-15Q-3-7-10-7Q-11 3 0 8Q11 3 10-7Q3-7 0-15M-14-4Q-12 13 0 14Q12 13 14-4Q10 6 0 11Q-10 6-14-4" />,
  <path
    d="M0-15Q7-9 4-2Q10-9 14-7Q13 4 4 5L9 12Q0 14-2 9Q-7 15-13 9L-7 3Q-15 1-13-7Q-7-9-4-2Q-7-9 0-15M-3 1a3 3 0 1 1 6 0a3 3 0 1 1-6 0"
    fillRule="evenodd"
  />,
  wheel(8, "M0-3Q-6-7 0-14Q6-7 0-3"),
];

/** The bare drawing, for use inside a larger SVG such as the month's seal. */
export function FlowerDrawing({ mark }: { mark: number }) {
  return <Fragment>{FLOWERS[markDrawing(mark)]}</Fragment>;
}

/**
 * A Purpose's flower. Decoration beside the Purpose's name, never instead of
 * it, so it is hidden from assistive technology.
 */
export function PurposeFlower({
  mark,
  className,
}: {
  mark: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="-16 -16 32 32"
      aria-hidden="true"
      fill="currentColor"
      className={cn("size-6 shrink-0", className)}
      style={{ color: markTone(mark) }}
    >
      <FlowerDrawing mark={mark} />
    </svg>
  );
}
