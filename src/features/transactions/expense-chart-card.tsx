import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Granularity } from "@/lib/chart-utils";
import { cn } from "@/lib/utils";

const GRANULARITIES: Granularity[] = ["day", "week", "month", "year"];

/**
 * The chart's card: title, granularity choice and, on the shared report, the
 * collapse toggle. The plot is passed in so the report can lazy-load it.
 *
 * The toggle lives in this card's own header on purpose. The shared report
 * used to wrap the chart in a separate collapsible box, which produced two
 * frames and two titles. Worse, Recharts' responsive container measured its
 * parent while that box was still animating from zero height and computed a
 * width wider than the screen, so opening the chart pushed the whole page
 * sideways. Mounting the plot only once it is actually visible fixes both.
 */
export function ExpenseChartCard({
  collapsible = false,
  defaultOpen = false,
  children,
}: {
  collapsible?: boolean;
  /**
   * Whether a collapsible card starts open. Followed until the reader toggles
   * it, because a width check (`useMediaQuery`) only settles after hydration.
   */
  defaultOpen?: boolean;
  children: (granularity: Granularity) => ReactNode;
}) {
  const t = useTranslations("transactions.chart");
  const [granularity, setGranularity] = useState<Granularity>("week");
  // null until the reader toggles; until then the card follows defaultOpen.
  const [open, setOpen] = useState<boolean | null>(null);
  const expanded = !collapsible || (open ?? defaultOpen);

  return (
    <Card>
      <CardHeader
        className={
          collapsible
            ? "flex flex-wrap items-center justify-between gap-x-3"
            : undefined
        }
      >
        <CardTitle
          className={collapsible ? "min-w-0 flex-[1_1_8rem]" : undefined}
        >
          {collapsible ? (
            <button
              type="button"
              onClick={() => setOpen(!expanded)}
              aria-expanded={expanded}
              className="flex min-h-11 w-full items-center gap-2 rounded-md py-1 text-left wrap-anywhere"
            >
              <span className="min-w-0 flex-1">{t("title")}</span>
              <ChevronDown
                aria-hidden
                className={cn(
                  "size-5 shrink-0 text-muted-foreground transition-transform",
                  expanded && "rotate-180"
                )}
              />
            </button>
          ) : (
            t("title")
          )}
        </CardTitle>
        {expanded && (
          <CardAction>
            <Select<Granularity>
              value={granularity}
              onValueChange={(value) => {
                if (value !== null) setGranularity(value);
              }}
            >
              <SelectTrigger
                size="sm"
                className={collapsible ? "min-h-11" : "w-[100px]"}
              >
                <SelectValue>
                  {(value: Granularity | null) =>
                    t(`granularity.${value ?? "day"}`)
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent align="end">
                {GRANULARITIES.map((value) => (
                  <SelectItem
                    key={value}
                    value={value}
                    className={collapsible ? "min-h-11" : undefined}
                  >
                    {t(`granularity.${value}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardAction>
        )}
      </CardHeader>
      {expanded && (
        <CardContent
          className={
            collapsible
              ? "sm:flex sm:min-h-[280px] sm:flex-col sm:justify-center"
              : undefined
          }
        >
          {children(granularity)}
        </CardContent>
      )}
    </Card>
  );
}
