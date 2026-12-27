import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  isLinkEdited,
  placeRefusal,
  ShareLinkForm,
} from "@/features/share-links/share-link-form";
import { actionError } from "@/i18n/keys";
import { messages, withIntl } from "@/test/intl";

vi.mock("@/server/share-links.actions", () => ({}));

const render = (node: React.ReactNode) =>
  renderToStaticMarkup(
    withIntl(
      <QueryClientProvider client={new QueryClient()}>
        {node}
      </QueryClientProvider>
    )
  );

describe("ShareLinkForm", () => {
  it("asks for a code, and shows the one a link already has", () => {
    const { code } = messages.shareLinks.form;
    expect(render(<ShareLinkForm purposes={[]} />)).toContain(code);
    expect(
      render(
        <ShareLinkForm
          purposes={[]}
          defaultValues={{
            id: "1",
            name: "Tên",
            code: "ma-dang-dung",
            purposeIds: [],
          }}
        />
      )
    ).toContain('value="ma-dang-dung"');
  });
});

describe("isLinkEdited", () => {
  const start = { name: "a", code: "", purposeIds: ["1", "2"] };

  it("is not an edit to end up where it started", () => {
    expect(isLinkEdited(start, start)).toBe(false);
    expect(isLinkEdited({ ...start, purposeIds: ["2", "1"] }, start)).toBe(
      false
    );
  });

  it("sees each field", () => {
    expect(isLinkEdited({ ...start, name: "b" }, start)).toBe(true);
    expect(isLinkEdited({ ...start, code: "x" }, start)).toBe(true);
    expect(isLinkEdited({ ...start, purposeIds: ["1"] }, start)).toBe(true);
    expect(isLinkEdited({ ...start, purposeIds: ["1", "3"] }, start)).toBe(
      true
    );
  });
});

describe("placeRefusal", () => {
  it("puts a taken code at its field, and only there", () => {
    const taken = actionError("errors.shareLinks.codeTaken");
    expect(placeRefusal(taken)).toEqual({ code: taken, bar: null });
  });

  it("leaves every other refusal to the save bar", () => {
    const gone = actionError("errors.shareLinks.notFound");
    expect(placeRefusal(gone)).toEqual({ code: null, bar: gone });
    expect(placeRefusal(null)).toEqual({ code: null, bar: null });
  });
});
