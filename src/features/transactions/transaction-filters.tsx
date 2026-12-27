import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, ChevronDown } from "lucide-react";
import { ResponsiveModal } from "@/components/responsive-modal";
import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { ChoiceSheet } from "@/features/dimensions/choice-sheet";
import { PurposeMark } from "@/features/dimensions/purpose-mark";
import { addMonths, formatMonth, getCurrentMonth } from "@/lib/format";
import type { TransactionSearch } from "@/lib/search-params";
import type { DimensionOption } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Past this many letters a value needs the whole line, and so do the others. */
const LONG_VALUE = 16;

/**
 * Three buttons, each showing what it is set to and opening a sheet of every
 * choice. They share a line while their words fit on one, and wrap as whole
 * buttons when not. The caller owns navigation: a change comes back as the part
 * of the search it replaces.
 *
 * A value that names no option, an id left in a URL after a delete, must not
 * read as "everything": the button says it is unknown and stays lit, because
 * the list below it really is being narrowed.
 */
export function TransactionFilters({
  search,
  purposes,
  fundingSources,
  firstMonth,
  rangeRef,
  onChange,
}: {
  search: TransactionSearch;
  purposes: DimensionOption[];
  fundingSources: DimensionOption[];
  firstMonth: string | null;
  /** The first button, where focus goes when what had it is gone. */
  rangeRef: React.RefObject<HTMLButtonElement | null>;
  onChange: (next: Partial<TransactionSearch>) => void;
}) {
  const t = useTranslations();
  const { fromMonth, toMonth, purpose, fundingSource } = search;
  const from = fromMonth && formatMonth(fromMonth);
  const to = toMonth && formatMonth(toMonth);
  const range =
    from && to
      ? from === to
        ? from
        : t("transactions.filter.range", { from, to })
      : from
        ? t("transactions.filter.since", { month: from })
        : to
          ? t("transactions.filter.until", { month: to })
          : null;
  const nameOf = (
    options: DimensionOption[],
    id: string | undefined,
    unknown: string
  ) => (id ? (options.find((o) => o.id === id)?.name ?? unknown) : null);
  const purposeName = nameOf(
    purposes,
    purpose,
    t("dimensions.purpose.unknown")
  );
  const fundingName = nameOf(
    fundingSources,
    fundingSource,
    t("dimensions.fundingSource.unknown")
  );
  const stacked = [range, purposeName, fundingName].some(
    (value) => value !== null && value.length > LONG_VALUE
  );

  return (
    <div
      className={cn(
        "flex flex-wrap gap-1.5 @max-[23rem]:gap-1",
        stacked && "flex-col"
      )}
    >
      <RangeFilter
        ref={rangeRef}
        value={range}
        fromMonth={fromMonth}
        toMonth={toMonth}
        firstMonth={firstMonth}
        onChange={onChange}
      />
      <ChoiceSheet
        title={t("dimensions.purpose.plural")}
        options={purposes}
        marked
        value={purpose}
        onChange={(next) => onChange({ purpose: next })}
        trigger={
          <FilterButton
            label={t("dimensions.purpose.plural")}
            chosen={purposeName}
            unset={t("common.all")}
            icon={
              purposes.some((o) => o.id === purpose) && (
                <PurposeMark id={purpose!} className="mr-0" />
              )
            }
          />
        }
      />
      <ChoiceSheet
        title={t("dimensions.fundingSource.plural")}
        options={fundingSources}
        value={fundingSource}
        onChange={(next) => onChange({ fundingSource: next })}
        trigger={
          <FilterButton
            label={t("dimensions.fundingSource.plural")}
            chosen={fundingName}
            unset={t("common.all")}
          />
        }
      />
    </div>
  );
}

/**
 * Shows its value once it has one, ticked, filled and edged, and until then
 * what it filters.
 */
function FilterButton({
  label,
  chosen,
  unset,
  icon,
  className,
  ...props
}: React.ComponentProps<typeof Button> & {
  label: string;
  /** What it is set to, or `null` while nothing is. */
  chosen: string | null;
  /** What a screen reader hears as the value while nothing is chosen. */
  unset: string;
  icon?: React.ReactNode;
}) {
  const t = useTranslations("transactions.filter");
  return (
    <Button
      aria-label={t("label", { label, value: chosen ?? unset })}
      data-set={chosen === null ? undefined : ""}
      className={cn(
        "min-w-0 flex-auto justify-between gap-1 px-2 text-left @max-[23rem]:gap-0.5 @max-[23rem]:px-1 @max-[23rem]:text-[0.8125rem] @max-[23rem]:tracking-[-0.015em]",
        chosen !== null &&
          "border-current bg-chosen font-[675] inset-ring inset-ring-current forced-colors:outline-3 forced-colors:-outline-offset-3 forced-colors:outline-[Highlight]",
        className
      )}
      {...props}
    >
      {chosen !== null && <Check aria-hidden className="size-4" />}
      {icon}
      <span className="min-w-0 flex-1">{chosen ?? label}</span>
      <ChevronDown aria-hidden className="size-4" />
    </Button>
  );
}

function RangeFilter({
  ref,
  value,
  fromMonth,
  toMonth,
  firstMonth,
  onChange,
}: {
  ref: React.RefObject<HTMLButtonElement | null>;
  value: string | null;
  fromMonth: string | undefined;
  toMonth: string | undefined;
  firstMonth: string | null;
  onChange: (range: Pick<TransactionSearch, "fromMonth" | "toMonth">) => void;
}) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const label = t("transactions.columns.date");

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={setOpen}
      title={label}
      trigger={
        <FilterButton
          ref={ref}
          label={value === null ? t("common.allTime") : label}
          chosen={value}
          unset={t("common.allTime")}
          // Too long to share a phone's line with both others.
          className={cn(value === null && "@max-[23rem]:basis-full")}
          aria-label={t("transactions.filter.label", {
            label,
            value: value ?? t("common.allTime"),
          })}
        />
      }
    >
      <RangeForm
        fromMonth={fromMonth}
        toMonth={toMonth}
        firstMonth={firstMonth}
        onChange={(range) => {
          setOpen(false);
          onChange(range);
        }}
      />
    </ResponsiveModal>
  );
}

/** Every month from the ledger's first to now, and any bound outside that. */
function monthOptions(
  now: string,
  firstMonth: string | null,
  ...bounds: (string | undefined)[]
): string[] {
  const months = new Set(bounds.filter((month) => month !== undefined));
  for (
    let month = now;
    month >= (firstMonth ?? now);
    month = addMonths(month, -1)
  ) {
    months.add(month);
  }
  return [...months].sort().reverse();
}

function RangeForm({
  fromMonth,
  toMonth,
  firstMonth,
  onChange,
}: {
  fromMonth: string | undefined;
  toMonth: string | undefined;
  firstMonth: string | null;
  onChange: (range: Pick<TransactionSearch, "fromMonth" | "toMonth">) => void;
}) {
  const t = useTranslations();
  const [from, setFrom] = useState(fromMonth);
  const [to, setTo] = useState(toMonth);
  const now = getCurrentMonth();
  const year = Number(now.slice(0, 4));
  const presets = [
    [t("common.allTime"), undefined, undefined],
    [t("common.monthRange.thisYear"), `${year}-01`, `${year}-12`],
    [t("common.monthRange.lastYear"), `${year - 1}-01`, `${year - 1}-12`],
    [t("common.monthRange.last6Months"), addMonths(now, -5), now],
    [t("common.monthRange.last12Months"), addMonths(now, -11), now],
  ] as const;
  const months = monthOptions(now, firstMonth, from, to);
  const picker = (
    label: string,
    value: string | undefined,
    onPick: (month: string | undefined) => void
  ) => (
    <label className="flex-[1_1_8rem] font-semibold">
      {label}
      <NativeSelect
        className="mt-1.5 w-full"
        value={value ?? ""}
        onChange={(event) => onPick(event.target.value || undefined)}
      >
        <NativeSelectOption value="">
          {t("transactions.filter.noBound")}
        </NativeSelectOption>
        {months.map((month) => (
          <NativeSelectOption key={month} value={month}>
            {formatMonth(month)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </label>
  );

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onChange({ fromMonth: from, toMonth: to });
      }}
    >
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(10rem,100%),1fr))] gap-2">
        {presets.map(([label, start, end]) => {
          const isPressed = start === fromMonth && end === toMonth;
          return (
            <li key={label} className="flex first:col-span-full">
              <Button
                aria-pressed={isPressed}
                className="flex-1"
                onClick={() => onChange({ fromMonth: start, toMonth: end })}
              >
                {label}
                {isPressed && <Check aria-hidden />}
              </Button>
            </li>
          );
        })}
      </ul>
      {/* A bound moved past the other takes it along, so the range is never
          backwards. */}
      <div className="my-4 flex flex-wrap gap-3">
        {picker(t("transactions.filter.from"), from, (month) => {
          setFrom(month);
          if (month && to && month > to) setTo(month);
        })}
        {picker(t("transactions.filter.to"), to, (month) => {
          setTo(month);
          if (month && from && month < from) setFrom(month);
        })}
      </div>
      <Button type="submit" variant="default" className="w-full">
        {t("common.apply")}
      </Button>
    </form>
  );
}
