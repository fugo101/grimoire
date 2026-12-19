import { describe, expect, it } from "vitest";
import { decideUpdateAction } from "./update-decision";

/*
 * `isModalOpen`/`hasTypedInput` read the live DOM, and neither Vitest project
 * has one (both run in `node`, and adding jsdom for two selectors is not worth
 * a dependency). They are verified by running the app in a browser instead —
 * see the PR for #196. The decision itself is pure and tested here.
 */
describe("decideUpdateAction", () => {
  const idle = { modalOpen: false, typedInput: false, mutating: 0 };

  it("reloads at once when nothing is open, typed or in flight", () => {
    expect(decideUpdateAction(idle)).toBe("reload");
  });

  it("shows the toast while a sheet or dialog is open", () => {
    expect(decideUpdateAction({ ...idle, modalOpen: true })).toBe("toast");
  });

  it("shows the toast while an inline form holds typed input", () => {
    expect(decideUpdateAction({ ...idle, typedInput: true })).toBe("toast");
  });

  it("shows the toast while a mutation is in flight", () => {
    expect(decideUpdateAction({ ...idle, mutating: 1 })).toBe("toast");
  });
});
