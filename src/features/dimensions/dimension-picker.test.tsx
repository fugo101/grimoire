import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  FundingSourcePicker,
  PurposeMultiPicker,
  PurposePicker,
} from "@/features/dimensions/dimension-picker";
import { messages, withIntl } from "@/test/intl";

/**
 * Server-rendered: which option is chosen, what the group is called and where
 * its error is announced are all decided during render, so static markup is
 * enough and needs no DOM environment.
 */
const PURPOSES = ["Mục một", "Mục hai", "Mục ba"].map((name, mark) => ({
  id: `purpose-${mark}`,
  name,
  createdAt: "2026-01-01 00:00:00",
  mark,
}));
const SOURCES = [
  { id: "source-1", name: "Nguồn một" },
  { id: "source-2", name: "Nguồn hai" },
];

const html = (node: React.ReactNode) => renderToStaticMarkup(withIntl(node));
const ofRole = (markup: string, role: string) =>
  [...markup.matchAll(new RegExp(`<[^>]+role="${role}"[^>]*>`, "g"))].map(
    ([tag]) => tag
  );
const checked = (tags: string[]) =>
  tags.map((tag) => tag.includes('aria-checked="true"'));
const noop = () => {};

describe("the two required choices", () => {
  it("choose nothing until the user answers", () => {
    const markup = html(
      <PurposePicker options={PURPOSES} value="" onChange={noop} errors={[]} />
    );
    expect(checked(ofRole(markup, "radio"))).toEqual([false, false, false]);
  });

  it("mark exactly the answer (positive control)", () => {
    const markup = html(
      <PurposePicker
        options={PURPOSES}
        value="purpose-1"
        onChange={noop}
        errors={[]}
      />
    );
    expect(checked(ofRole(markup, "radio"))).toEqual([false, true, false]);
  });

  it("draw a flower for a Purpose and never for a Funding Source", () => {
    const purposes = html(
      <PurposePicker options={PURPOSES} value="" onChange={noop} errors={[]} />
    );
    const sources = html(
      <FundingSourcePicker
        options={SOURCES}
        value=""
        onChange={noop}
        errors={[]}
      />
    );
    expect(purposes.match(/<svg/g)).toHaveLength(PURPOSES.length);
    expect(sources).not.toContain("<svg");
    expect(sources).toContain(SOURCES[0].name);
  });

  it("are named by their question and point at their error", () => {
    const markup = html(
      <FundingSourcePicker
        options={SOURCES}
        value=""
        onChange={noop}
        errors={[{ message: "dimensions.fundingSource.required" }]}
      />
    );
    const [group] = ofRole(markup, "radiogroup");
    const idOf = (attribute: string) =>
      group.match(new RegExp(`${attribute}="([^"]+)"`))?.[1];
    const textOf = (id: string | undefined) =>
      markup.match(new RegExp(`<p id="${id}"[^>]*>([^<]*)<`))?.[1];
    const words = messages.dimensions.fundingSource;
    expect(textOf(idOf("aria-labelledby"))).toBe(words.question);
    expect(textOf(idOf("aria-describedby"))).toBe(words.required);
    expect(group).toContain('aria-invalid="true"');
  });

  it("say so when there is nothing to choose from", () => {
    const markup = html(
      <PurposePicker options={[]} value="" onChange={noop} errors={[]} />
    );
    expect(markup).toContain(messages.dimensions.purpose.emptyTitle);
  });
});

describe("PurposeMultiPicker", () => {
  it("ticks every Purpose in the scope and no other", () => {
    const markup = html(
      <PurposeMultiPicker
        label="Mục được chia sẻ"
        options={PURPOSES}
        value={["purpose-0", "purpose-2"]}
        onChange={noop}
        errors={[]}
      />
    );
    expect(checked(ofRole(markup, "checkbox"))).toEqual([true, false, true]);
  });
});
