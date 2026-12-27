import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, ChevronDown } from "lucide-react";
import { ResponsiveModal } from "@/components/responsive-modal";
import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { PurposeFlower } from "@/features/dimensions/purpose-flower";
import { addMonths, getCurrentMonth } from "@/lib/format";
import type { TransactionSearch } from "@/lib/search-params";
import type { DimensionOption, PurposeListItem } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Three buttons, each showing what it is set to and opening a sheet of every
 * choice. The caller owns navigation: a change comes back as the part of the
 * search it replaces.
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
  purposes: PurposeListItem[];
  fundingSources: DimensionOption[];
  firstMonth: string | null;
  /** The first button, where focus goes once the filters are cleared. */
  rangeRef: React.RefObject<HTMLButtonElement | null>;
  onChange: (next: Partial<TransactionSearch>) => void;
}) {
  const tPurpose = useTranslations("dimensions.purpose");
  const tFunding = useTranslations("dimensions.fundingSource");

  return (
    <div className="flex flex-wrap items-stretch gap-1 max-[19.5rem]:flex-col book:min-[64rem]:gap-1.5">
      <RangeFilter
        ref={rangeRef}
        fromMonth={search.fromMonth}
        toMonth={search.toMonth}
        firstMonth={firstMonth}
        onChange={onChange}
      />
      <ChoiceFilter
        label={tPurpose("plural")}
        unknown={tPurpose("unknown")}
        options={purposes}
        value={search.purpose}
        onChange={(purpose) => onChange({ purpose })}
      />
      <ChoiceFilter
        label={tFunding("plural")}
        unknown={tFunding("unknown")}
        options={fundingSources}
        value={search.fundingSource}
        onChange={(fundingSource) => onChange({ fundingSource })}
      />
    </div>
  );
}

function FilterButton({
  label,
  value,
  active,
  icon,
  className,
  ...props
}: React.ComponentProps<typeof Button> & {
  label: string;
  value: string;
  active: boolean;
  icon?: React.ReactNode;
}) {
  const t = useTranslations("transactions.filter");
  return (
    <Button
      variant="outline"
      aria-label={t("label", { label, value })}
      className={cn(
        "h-auto min-h-11 max-w-full min-w-0 flex-1 gap-1 rounded-full border-border px-1.5 py-1.5 text-[0.8125rem] wrap-anywhere whitespace-normal max-[24rem]:text-xs book:flex-none book:text-left book:max-[64rem]:px-1.75 book:min-[64rem]:gap-2 book:min-[64rem]:px-3 book:min-[64rem]:text-sm",
        // A long value gets a line of its own on a phone.
        value.length > 16 &&
          "basis-full justify-between rounded-2xl px-3 text-left book:basis-auto book:rounded-full",
        active && "bg-accent font-bold text-brand",
        className
      )}
      {...props}
    >
      {icon}
      <span className="min-w-0">{active ? value : label}</span>
      <ChevronDown aria-hidden />
    </Button>
  );
}

const OPTION =
  "h-auto min-h-12 w-full shrink justify-start gap-3 px-3 py-2 text-left wrap-anywhere whitespace-normal aria-pressed:bg-accent aria-pressed:font-bold aria-pressed:text-brand";

/**
 * One dimension's filter. A value that names no option, an id left in a URL
 * after a delete, must not read as "everything": the button says it is unknown
 * and stays lit, because the list below it really is being narrowed.
 */
function ChoiceFilter({
  label,
  unknown,
  options,
  value,
  onChange,
}: {
  label: string;
  unknown: string;
  options: (DimensionOption & { mark?: number })[];
  value: string | undefined;
  onChange: (value: string | undefined) => void;
}) {
  const t = useTranslations("common");
  const [open, setOpen] = useState(false);
  const pressed = useRef<HTMLButtonElement>(null);
  const selected = options.find((option) => option.id === value);
  const choose = (next: string | undefined) => {
    setOpen(false);
    if (next !== value) onChange(next);
  };

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={setOpen}
      title={label}
      initialFocus={() => {
        pressed.current?.scrollIntoView({ block: "center" });
        return pressed.current ?? true;
      }}
      trigger={
        <FilterButton
          label={label}
          value={value ? (selected?.name ?? unknown) : t("all")}
          active={Boolean(value)}
          icon={
            selected?.mark !== undefined && (
              <PurposeFlower
                mark={selected.mark}
                className="size-5 max-book:hidden"
              />
            )
          }
        />
      }
    >
      <ul className="flex flex-col gap-0.5">
        {[{ id: undefined, name: t("all"), mark: undefined }, ...options].map(
          (option) => {
            const isPressed = option.id === value;
            return (
              <li key={option.id ?? ""}>
                <Button
                  ref={isPressed ? pressed : undefined}
                  variant="ghost"
                  size="lg"
                  aria-pressed={isPressed}
                  className={OPTION}
                  onClick={() => choose(option.id)}
                >
                  {option.mark !== undefined && (
                    <PurposeFlower mark={option.mark} />
                  )}
                  <span className="min-w-0">{option.name}</span>
                  {isPressed && <Check className="ml-auto" />}
                </Button>
              </li>
            );
          }
        )}
      </ul>
    </ResponsiveModal>
  );
}

/** `2026-12` as `12/2026`, the short form used wherever a month is a label. */
const shortMonth = (month: string) => month.split("-").reverse().join("/");

function RangeFilter({
  ref,
  fromMonth,
  toMonth,
  firstMonth,
  onChange,
}: {
  ref: React.RefObject<HTMLButtonElement | null>;
  fromMonth: string | undefined;
  toMonth: string | undefined;
  firstMonth: string | null;
  onChange: (range: Pick<TransactionSearch, "fromMonth" | "toMonth">) => void;
}) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const label = t("transactions.columns.date");
  const from = fromMonth && shortMonth(fromMonth);
  const to = toMonth && shortMonth(toMonth);
  const value =
    from && to
      ? from === to
        ? from
        : t("transactions.filter.range", { from, to })
      : from
        ? t("transactions.filter.since", { month: from })
        : to
          ? t("transactions.filter.until", { month: to })
          : t("common.allTime");

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={setOpen}
      title={label}
      trigger={
        <FilterButton
          ref={ref}
          label={value}
          value={value}
          active={Boolean(fromMonth || toMonth)}
          aria-label={t("transactions.filter.label", { label, value })}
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
    <label className="flex-[1_0_8rem] text-sm font-semibold">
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
            {shortMonth(month)}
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
      <ul className="flex flex-col gap-0.5">
        {presets.map(([label, start, end]) => {
          const isPressed = start === fromMonth && end === toMonth;
          return (
            <li key={label}>
              <Button
                variant="ghost"
                size="lg"
                aria-pressed={isPressed}
                className={OPTION}
                onClick={() => onChange({ fromMonth: start, toMonth: end })}
              >
                {label}
                {isPressed && <Check className="ml-auto" />}
              </Button>
            </li>
          );
        })}
      </ul>
      {/* A bound moved past the other takes it along, so the range is never
          backwards. */}
      <div className="my-4 flex flex-wrap gap-4 border-t pt-4">
        {picker(t("transactions.filter.from"), from, (month) => {
          setFrom(month);
          if (month && to && month > to) setTo(month);
        })}
        {picker(t("transactions.filter.to"), to, (month) => {
          setTo(month);
          if (month && from && month < from) setFrom(month);
        })}
      </div>
      <Button type="submit" size="lg" className="w-full">
        {t("common.apply")}
      </Button>
    </form>
  );
}
