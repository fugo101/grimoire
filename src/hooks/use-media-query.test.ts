import fs from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { BOOK_QUERY } from "./use-media-query";

// The rail appears by CSS and the dialog replaces the sheet by JavaScript; two
// different widths would put a phone's sheet over a desktop's rail.
it("BOOK_QUERY is the `book` breakpoint in app.css", () => {
  const css = fs.readFileSync(
    path.resolve(import.meta.dirname, "../styles/app.css"),
    "utf8"
  );
  const book = /--breakpoint-book: ([^;]+);/.exec(css)?.[1];
  expect(book).toBeDefined();
  expect(BOOK_QUERY).toBe(`(min-width: ${book})`);
});
