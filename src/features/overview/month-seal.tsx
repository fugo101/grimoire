import { useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ChevronRight } from "lucide-react";
import { Amount } from "@/components/amount";
import { Ornament } from "@/components/ornament";
import { ResponsiveModal } from "@/components/responsive-modal";
import {
  FlowerDrawing,
  PurposeFlower,
} from "@/features/dimensions/purpose-flower";
import {
  arc,
  point,
  sealBands,
  sealStrokes,
  type SealBand,
} from "@/features/overview/seal-geometry";
import { useFormatters } from "@/hooks/use-formatters";
import { formatShare } from "@/lib/format";
import { markTone } from "@/lib/purpose-marks";
import { transactionsHref } from "@/lib/search-params";
import type { PurposeTotal } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * The month as a seal around its total. Bands say where the money went: each
 * one's length is that Purpose's share, in the order of the ranking beside it.
 * The strokes outside say how often: one per transaction, in fives.
 *
 * The drawing is decoration over data that is all in text as well: the shares
 * are read out from the hidden list, and touching the seal anywhere opens the
 * same lines by name. It is one button, not one per band, so a two-pixel band
 * is as easy to ask about as a wide one and the keyboard passes it in one Tab.
 *
 * `turnFrom` is the angle the seal settles from after a step to another month;
 * mount it under a new `key` for that to play.
 */
export function MonthSeal({
  month,
  total,
  count,
  items,
  markOf,
  turnFrom,
}: {
  month: string;
  total: number;
  count: number;
  items: PurposeTotal[];
  markOf: (id: string) => number;
  turnFrom: number;
}) {
  const t = useTranslations("overview");
  const { formatVND } = useFormatters();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const pickedLine = useRef<HTMLAnchorElement>(null);
  const bands = sealBands(items, total);

  const drawing = (
    <svg
      viewBox="-218 -218 436 436"
      aria-hidden="true"
      className="block h-auto w-full text-brand"
    >
      <circle
        r="144"
        fill="none"
        className="stroke-border"
        strokeWidth="1.25"
      />
      <g
        className={cn(turnFrom !== 0 && "motion-safe:animate-seal-bands")}
        style={{ "--seal-from": `${turnFrom}deg` } as React.CSSProperties}
      >
        {bands.map((band, i) => (
          <Band
            key={band.id}
            band={band}
            tone={markTone(markOf(band.id))}
            title={`${items[i].name} · ${formatVND(items[i].total)}`}
          />
        ))}
        {bands.map(
          (band) =>
            band.gap > 0 && (
              <path
                key={band.id}
                d="M0-149V-195"
                transform={`rotate(${band.start * 360})`}
                strokeWidth={band.gap}
                className="pointer-events-none stroke-background"
              />
            )
        )}
        {bands.map((band) => (
          <BandFlower key={band.id} band={band} mark={markOf(band.id)} />
        ))}
      </g>
      {count > 0 && (
        <g
          className={cn(
            "pointer-events-none",
            turnFrom !== 0 && "motion-safe:animate-seal-strokes"
          )}
          style={{ "--seal-from": `${turnFrom}deg` } as React.CSSProperties}
        >
          <circle
            r="199"
            fill="none"
            className="stroke-border"
            strokeWidth="1.25"
          />
          {sealStrokes(count).map(({ at, long }, i) => (
            <path
              key={i}
              data-stroke=""
              d={long ? "M0-199V-214" : "M0-199V-208"}
              transform={`rotate(${at * 360})`}
              stroke="currentColor"
              strokeWidth={count > 130 ? 1.95 : 2.6}
            />
          ))}
        </g>
      )}
    </svg>
  );

  return (
    <figure
      aria-label={t("seal.label")}
      className="book:mt-4 book:mb-3.5 book:max-w-108 @container relative mx-auto my-2.5 w-full max-w-88"
    >
      {count > 0 ? (
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={t("breakdown.title")}
          className="block w-full cursor-pointer touch-manipulation rounded-full bg-[radial-gradient(circle,var(--glow)_30%,transparent_68%)] outline-offset-2 focus-visible:outline-3"
          onClick={(event) => {
            const band = (event.target as Element).closest("[data-purpose]");
            setPicked(band?.getAttribute("data-purpose") ?? null);
            setOpen(true);
          }}
        >
          {drawing}
        </button>
      ) : (
        <div className="rounded-full bg-[radial-gradient(circle,var(--glow)_30%,transparent_68%)]">
          {drawing}
        </div>
      )}

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <Ornament className="book:mb-3 mb-2 h-5.5 w-20 text-brand @max-[17rem]:hidden" />
        <p className="book:text-[0.9375rem] text-sm text-muted-foreground @max-[18rem]:absolute @max-[18rem]:bottom-full @max-[18rem]:text-xs">
          {t("total.label")}
        </p>
        <Amount
          value={total}
          className={cn(
            "leading-[1.48] font-semibold tracking-[-0.038em]",
            total >= 1e9
              ? "text-[max(0.75rem,min(1.95rem,6.65cqi))]"
              : total >= 1e8
                ? "text-[max(0.75rem,min(2.25rem,7.8cqi))]"
                : "text-[max(0.75rem,min(2.375rem,8.7cqi))]"
          )}
        />
        <p className="book:mt-1.5 book:text-[0.9375rem] mt-0.5 text-sm @max-[18rem]:text-xs">
          {t("total.count", { count })}
        </p>
        {count > 0 && (
          <p className="book:text-[0.8125rem] text-xs leading-snug text-muted-foreground @max-[18rem]:absolute @max-[18rem]:top-full">
            {t("seal.strokeKey")}
          </p>
        )}
      </div>

      <ul className="sr-only">
        {items.map((item) => (
          <li key={item.id}>
            {item.name} {formatShare(item.total / total)}
          </li>
        ))}
      </ul>

      <ResponsiveModal
        open={open}
        onOpenChange={setOpen}
        title={t("breakdown.title")}
        initialFocus={() => {
          pickedLine.current?.scrollIntoView({ block: "center" });
          return pickedLine.current ?? true;
        }}
      >
        <ul>
          {items.map((item) => (
            <li key={item.id} className="border-b">
              <Link
                ref={item.id === picked ? pickedLine : undefined}
                href={transactionsHref({
                  fromMonth: month,
                  toMonth: month,
                  purpose: item.id,
                })}
                prefetch={false}
                className={cn(
                  "flex min-h-12 flex-wrap items-center gap-2 px-2 py-2 text-[0.9375rem] hover:bg-accent",
                  item.id === picked &&
                    "rounded-lg bg-accent font-bold text-brand"
                )}
              >
                <PurposeFlower mark={markOf(item.id)} />
                <span className="min-w-0 flex-[1_0_6rem] wrap-anywhere">
                  {item.name}
                </span>
                <Amount value={item.total} className="ml-auto" />
                <ChevronRight className="size-5" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </ResponsiveModal>
    </figure>
  );
}

function Band({
  band,
  tone,
  title,
}: {
  band: SealBand;
  tone: string;
  title: string;
}) {
  const line = (radius: number, className: string, width: number) =>
    band.share === 1 ? (
      <circle
        r={radius}
        fill="none"
        strokeWidth={width}
        className={className}
      />
    ) : (
      <path
        d={arc(band.start, band.share, radius)}
        fill="none"
        strokeWidth={width}
        className={className}
      />
    );
  return (
    <g data-purpose={band.id} className="group/band" style={{ color: tone }}>
      {line(172, "stroke-current group-hover/band:[stroke-width:34]", 30)}
      {line(151, "stroke-current", 2)}
      {line(193, "stroke-current", 2)}
      {/* Wider than the band, so a thin one can still be touched. */}
      {line(172, "stroke-transparent [pointer-events:stroke]", 56)}
      <title>{title}</title>
    </g>
  );
}

function BandFlower({ band, mark }: { band: SealBand; mark: number }) {
  const middle = band.start + band.share / 2;
  if (band.pin === null) {
    return (
      <g
        className="pointer-events-none fill-background"
        transform={`translate(${point(middle, 172)}) scale(0.84)`}
      >
        <FlowerDrawing mark={mark} />
      </g>
    );
  }
  return (
    <g
      data-purpose={band.id}
      fill="currentColor"
      style={{ color: markTone(mark) }}
    >
      <path
        d={`M${point(middle, 150)}L${point(band.pin, 137)}`}
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <g transform={`translate(${point(band.pin, 124)}) scale(0.88)`}>
        <circle r="18" fill="transparent" />
        <FlowerDrawing mark={mark} />
      </g>
    </g>
  );
}
