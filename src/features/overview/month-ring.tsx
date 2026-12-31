import { useTranslations } from "next-intl";
import { HeadlineAmount } from "@/components/amount";
import { Skeleton } from "@/components/ui/skeleton";
import { FigureLabel } from "@/components/updating";
import { RING, ringBands } from "@/features/overview/ring-geometry";
import { rankLineId } from "@/features/overview/purpose-ranking";
import { useFormatters } from "@/hooks/use-formatters";
import type { Trouble } from "@/hooks/use-screen-query";
import { purposeTone } from "@/lib/purpose-tone";
import type { PurposeTotal } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * The month as a ring around its total: each band's length is that Purpose's
 * share, in the order of the ranking, which says the same in text. So the
 * drawing is hidden from screen readers.
 *
 * Touching a band or its percentage goes to that Purpose's line; the keyboard
 * goes to the first. It is one button, one Tab stop, but it takes the pointer
 * only where something is drawn: a tap in the hole must do nothing.
 *
 * In a narrow ring the caption and total stand above it, and come first in the
 * markup for that reason.
 */
export function MonthRing({
  month,
  until,
  total,
  count,
  items,
  settle,
  isUpdating = false,
  trouble,
  className,
}: {
  month: string;
  /** `DD/MM` while the month is still running, otherwise null. */
  until: string | null;
  /** These two undefined, and no items, until they are known. */
  total: number | undefined;
  count: number | undefined;
  items: PurposeTotal[];
  /** After a step to another month, not on first load. */
  settle: boolean;
  /** While these are not yet the figures asked for. */
  isUpdating?: boolean;
  trouble?: Trouble;
  className?: string;
}) {
  const t = useTranslations("overview");
  const { formatShare } = useFormatters();
  const bands = ringBands(items, total ?? 0);

  const drawing = (
    <>
      <svg
        viewBox="0 0 360 360"
        fill="none"
        aria-hidden="true"
        className="block w-full forced-color-adjust-none"
      >
        <g strokeWidth={RING.width}>
          {bands.length === 0 ? (
            <circle
              cx={RING.centre}
              cy={RING.centre}
              r={RING.radius}
              className="stroke-rail forced-colors:stroke-[GrayText]"
            />
          ) : (
            bands.map((band) => {
              const props = {
                "data-band": band.id,
                className:
                  "cursor-pointer stroke-(--tone) [pointer-events:stroke] forced-colors:stroke-[CanvasText]",
                style: { "--tone": purposeTone(band.id) } as object,
              };
              return band.path === null ? (
                <circle
                  key={band.id}
                  cx={RING.centre}
                  cy={RING.centre}
                  r={RING.radius}
                  {...props}
                />
              ) : (
                <path key={band.id} d={band.path} {...props} />
              );
            })
          )}
        </g>
        {bands.map(
          ({ id, join }) =>
            join && (
              <path
                key={id}
                d={join.d}
                strokeWidth={join.width}
                className="stroke-card forced-colors:stroke-[Canvas]"
              />
            )
        )}
      </svg>
      {bands.map(
        ({ id, share, label }) =>
          label && (
            <span
              key={id}
              data-band={id}
              aria-hidden="true"
              className="pointer-events-auto absolute -translate-1/2 cursor-pointer rounded-lg bg-card px-1 py-0.5 text-small leading-[1.3] font-[625] whitespace-nowrap @max-[17rem]:hidden"
              style={{ left: `${label.left}%`, top: `${label.top}%` }}
            >
              {formatShare(share, { fine: items.length > 6 })}
            </span>
          )
      )}
    </>
  );

  return (
    <figure
      aria-label={t("seal.label")}
      className={cn("@container mx-auto w-full", className)}
    >
      <div className="relative">
        <figcaption
          aria-live="polite"
          className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center text-center text-small leading-[1.4] text-muted-foreground @max-[17rem]:static @max-[17rem]:mb-2 @max-[17rem]:text-[0.8125rem]"
        >
          <p className="text-balance">
            <FigureLabel isUpdating={isUpdating} trouble={trouble}>
              {until ? t("total.labelUntil", { day: until }) : t("total.label")}
            </FigureLabel>
          </p>
          <HeadlineAmount
            value={total}
            scale="ring"
            className="mt-1.5 mb-2 text-foreground"
          />
          {count !== 0 && (
            // Stays in the hole when the rest has moved above the ring.
            <p className="@max-[17rem]:absolute @max-[17rem]:inset-x-[20%] @max-[17rem]:bottom-[50cqi] @max-[17rem]:translate-y-1/2">
              {count === undefined ? <Skeleton /> : t("total.count", { count })}
            </p>
          )}
        </figcaption>
        <div
          key={month}
          className={cn(settle && "animate-settle motion-reduce:animate-none")}
        >
          {bands.length === 0 ? (
            drawing
          ) : (
            <button
              type="button"
              aria-label={t("seal.open")}
              className="pointer-events-none relative block w-full rounded-full focus-visible:outline-3 focus-visible:outline-offset-2 forced-colors:focus-visible:outline-[Highlight]"
              onClick={(event) => {
                // A key press lands on the button itself, not on a band.
                const band = (event.target as Element).closest("[data-band]");
                const line = document.getElementById(
                  rankLineId(band?.getAttribute("data-band") ?? bands[0].id)
                );
                line?.focus({ preventScroll: true });
                line?.scrollIntoView({ block: "center" });
              }}
            >
              {drawing}
            </button>
          )}
        </div>
      </div>
    </figure>
  );
}
