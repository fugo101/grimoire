import { describe, expect, it } from "vitest";
import {
  calendarPeriods,
  chartSpan,
  getGroupLabel,
  groupTransactionsByGranularity,
  type GroupLabels,
} from "@/lib/chart-utils";

/**
 * The week and month axis labels are Vietnamese abbreviations ("T5" for tuần
 * 5, "Th.07/26" for tháng 7) — words, so they come from the catalog through
 * `labels`. These are the labels the chart drew when the abbreviations were
 * hardcoded, so the move is pinned as a no-op for Vietnamese.
 */
const VI: GroupLabels = {
  week: (week) => `T${week}`,
  month: (month, year) => `Th.${month}/${year}`,
};

describe("getGroupLabel", () => {
  it("draws the labels the chart has always drawn", () => {
    expect(getGroupLabel("2026-07-15", "day", VI)).toBe("15/07");
    expect(getGroupLabel("2026-W05", "week", VI)).toBe("T5");
    expect(getGroupLabel("2026-07", "month", VI)).toBe("Th.07/26");
    expect(getGroupLabel("2026", "year", VI)).toBe("2026");
  });

  it("takes its words from `labels` (control)", () => {
    const other: GroupLabels = {
      week: (week) => `W${week}`,
      month: (month, year) => `${month}/${year}`,
    };
    expect(getGroupLabel("2026-W05", "week", other)).toBe("W5");
    expect(getGroupLabel("2026-07", "month", other)).toBe("07/26");
  });
});

describe("groupTransactionsByGranularity", () => {
  it("labels every bucket, including the empty ones between", () => {
    const points = groupTransactionsByGranularity(
      [
        { amount: 100, date: "2026-05-02T08:00" },
        { amount: 50, date: "2026-07-20T08:00" },
      ],
      "month",
      VI
    );
    expect(points.map((p) => [p.label, p.total])).toEqual([
      ["Th.05/26", 100],
      ["Th.06/26", 0],
      ["Th.07/26", 50],
    ]);
  });
});

describe("chartSpan", () => {
  const today = new Date("2026-12-27T10:00");
  const span = (
    filter: { fromMonth?: string; toMonth?: string },
    firstMonth: string | null = "2026-03",
    dates: string[] = []
  ) =>
    chartSpan(
      dates.map((date) => ({ date })),
      { ...filter, firstMonth, today }
    );

  it("runs from the ledger's first month to today when nothing bounds it", () => {
    expect(span({})).toEqual({ start: "2026-03-01", end: "2026-12-27" });
  });

  it("covers a past month whole and stops the current one at today", () => {
    expect(span({ fromMonth: "2026-11", toMonth: "2026-11" })).toEqual({
      start: "2026-11-01",
      end: "2026-11-30",
    });
    expect(span({ fromMonth: "2026-12", toMonth: "2026-12" })).toEqual({
      start: "2026-12-01",
      end: "2026-12-27",
    });
  });

  it("reaches out to a row dated after today, but not past the filter", () => {
    const future = ["2027-01-09T08:00"];
    expect(span({}, "2026-03", future).end).toBe("2027-01-09");
    expect(span({ toMonth: "2026-12" }, "2026-03", future).end).toBe(
      "2026-12-31"
    );
  });

  it("does not start before the ledger does, however far back is asked", () => {
    expect(span({ fromMonth: "1000-01" }).start).toBe("2026-03-01");
    // The control: a later bound is honoured.
    expect(span({ fromMonth: "2026-05" }).start).toBe("2026-05-01");
  });

  it("is never backwards", () => {
    for (const [filter, first] of [
      [{ fromMonth: "2028-01" }, "2026-03"],
      [{ toMonth: "2025-06" }, "2026-03"],
      [{}, null],
    ] as const) {
      const { start, end } = span(filter, first);
      expect(start <= end).toBe(true);
    }
  });
});

describe("calendarPeriods", () => {
  const rows = [
    { amount: 100, date: "2026-12-30T08:00" },
    { amount: 50, date: "2027-01-02T08:00" },
    { amount: 7, date: "2027-01-12T23:59" },
  ];

  it("keeps an ISO week whole across the new year and clips the ends", () => {
    expect(
      calendarPeriods(rows, "week", { start: "2026-12-30", end: "2027-01-12" })
    ).toEqual([
      { key: "2026-W53", start: "2026-12-30", end: "2027-01-03", total: 150 },
      { key: "2027-W01", start: "2027-01-04", end: "2027-01-10", total: 0 },
      { key: "2027-W02", start: "2027-01-11", end: "2027-01-12", total: 7 },
    ]);
  });

  it.each([
    ["day", 14],
    ["month", 2],
    ["year", 2],
  ] as const)("adds up to the same total by %s", (unit, count) => {
    const periods = calendarPeriods(rows, unit, {
      start: "2026-12-30",
      end: "2027-01-12",
    });
    expect(periods).toHaveLength(count);
    expect(periods.reduce((sum, p) => sum + p.total, 0)).toBe(157);
  });
});
