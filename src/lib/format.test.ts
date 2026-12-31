import { describe, expect, it } from "vitest";
import {
  entryTime,
  formatDay,
  formatMonth,
  formatMonthLabel,
  formatRelativeDay,
  formatShare,
  formatVND,
} from "@/lib/format";

/**
 * The locale moved from a hardcoded "vi-VN" to a parameter. For "vi" every
 * output below is the one this file produced before the move, character for
 * character — the change is plumbing, not presentation. The "en" cases are
 * the control that the parameter is actually read: if it were ignored they
 * would come out Vietnamese and fail.
 */
describe("formatVND", () => {
  it("groups with dots and suffixes ₫ in Vietnamese", () => {
    expect(formatVND(1_234_567, "vi")).toBe("1.234.567\u00a0₫");
    expect(formatVND(0, "vi")).toBe("0\u00a0₫");
  });

  it("uses a real minus sign, not a hyphen", () => {
    expect(formatVND(-1_234, "vi")).toBe("−1.234\u00a0₫");
  });

  it("falls back to zero for a non-finite amount", () => {
    expect(formatVND(Number.NaN, "vi")).toBe("0\u00a0₫");
  });

  it("changes only the grouping with the locale, never the currency", () => {
    expect(formatVND(1_234_567, "en")).toBe("1,234,567\u00a0₫");
  });
});

describe("formatMonthLabel", () => {
  const label = (month: string, year: string) => `Tháng ${month} / ${year}`;

  it("hands the month without its leading zero, and the year untouched", () => {
    expect(formatMonthLabel("2026-07", label)).toBe("Tháng 7 / 2026");
    expect(formatMonthLabel("2026-12", label)).toBe("Tháng 12 / 2026");
  });

  it("returns a malformed key as-is", () => {
    expect(formatMonthLabel("2026", label)).toBe("2026");
  });
});

describe("formatRelativeDay", () => {
  const words = { today: "Hôm nay", yesterday: "Hôm qua" };
  const now = new Date(2026, 6, 15, 9, 0);

  it("names today and yesterday by calendar day, not elapsed hours", () => {
    expect(formatRelativeDay("2026-07-15T00:05", words, now)).toBe("Hôm nay");
    expect(formatRelativeDay("2026-07-14T23:30", words, now)).toBe("Hôm qua");
  });

  it("drops the year only when it is the current one", () => {
    expect(formatRelativeDay("2026-07-01T08:00", words, now)).toBe("01/07");
    expect(formatRelativeDay("2025-07-01T08:00", words, now)).toBe(
      "01/07/2025"
    );
  });

  it("returns an unparseable value as-is", () => {
    expect(formatRelativeDay("not-a-date", words, now)).toBe("not-a-date");
  });
});

describe("formatShare", () => {
  const share = (value: number, fine = false) =>
    formatShare(value, "vi", { fine });

  it("writes whole numbers, and one decimal in a long list", () => {
    expect([0, 0.01, 0.336, 1].map((value) => share(value))).toEqual([
      "0%",
      "1%",
      "34%",
      "100%",
    ]);
    expect(share(0.336, true)).toBe("33,6%");
  });

  it("is never nothing for something, nor everything for less", () => {
    expect(share(0.0042)).toBe("0,42%");
    expect(share(0.00001)).toBe("<0,01%");
    expect(share(0.9867)).toBe("98,67%");
    expect(share(0.99999)).toBe(">99,99%");
  });

  it("takes the decimal separator from the locale", () => {
    expect(formatShare(0.9867, "en")).toBe("98.67%");
  });
});

describe("short dates", () => {
  it("writes a month and a day the way they are read in Vietnam", () => {
    expect(formatMonth("2026-07")).toBe("07/2026");
    expect(formatDay("2026-07-05")).toBe("05/07/2026");
    expect(formatDay("2026-07-05T08:30")).toBe("05/07/2026");
  });
});

describe("entryTime", () => {
  it("reads SQLite's UTC as the time in Vietnam", () => {
    expect(entryTime("2026-12-07 01:30:59")).toEqual({
      day: "2026-12-07",
      time: "08:30",
    });
  });

  it("moves to the next day, month and year where Vietnam has", () => {
    expect(entryTime("2026-12-31 17:00:00")).toEqual({
      day: "2027-01-01",
      time: "00:00",
    });
  });

  it("says nothing for what is not a time", () => {
    expect(entryTime("")).toBeNull();
  });
});
