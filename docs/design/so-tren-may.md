# Sổ trên máy ("the ledger on the phone")

The design the UI follows. It was drawn as an HTML prototype on invented data and approved; these are its rules, kept because the code alone cannot say which of them are deliberate. Names are the ones in `src/styles/app.css`.

It replaced "Ấn tháng" (2.9.0), which its owner found handsome but too whimsical: the people who open a Share Link are older relatives who did not choose this app. So: no illustrations, no decorative type, nothing to learn before reading a number, and the same look in the app and on the Public Report.

White groups sit on warm grey. One blue means "you can act on this". A quantity is a neutral bar. Everything else is text.

## Type and spacing

- Inter, upright variable, in the Latin and Vietnamese subsets with their Unicode ranges (₫ is in the second). Tabular figures everywhere, a full amount never breaks across lines, and headline amounts are sized by their container so that they always fit (`HeadlineAmount`).
- Weight carries the hierarchy: 400 for context, 500–550 for notes and values, 600 for labels and controls, 650–675 for names, amounts, headings and what is chosen, 715 for a headline total.
- `--small`, `--hit` and `--gap` are the three sizes that differ between the two sites: .875rem, 2.75rem and 1rem in the app, 1.0625rem, 3rem and 1.25rem on a Public Report. `data-reader` on the report's page switches them for the whole document, sheets included, and the `reader:` variant covers what else differs. No text on a report is under 1.0625rem.
- One radius, .75rem, on groups, fields and buttons. Marks and bars are square. Rules are 1px, and there are no shadows. A bottom sheet rounds only its top corners.
- Group padding is `--inset`, and titles, dividers, labels and amounts all line up on it. Amounts share one right edge down the page.

## Colour

| Token                                    | Light                   | Dark                    | Job                                              |
| ---------------------------------------- | ----------------------- | ----------------------- | ------------------------------------------------ |
| `--background`                           | #f2f1ee                 | #141617                 | The page, and the browser's own bars             |
| `--card`, `--popover`                    | #ffffff                 | #222627                 | Groups, navigation, sheets, gaps in the ring     |
| `--field`                                | #fafaf9                 | #303537                 | Fields, options not chosen, quiet removals       |
| `--foreground`                           | #202423                 | #f8f9f8                 | Text and figures                                 |
| `--muted-foreground`                     | #474d4c                 | #ced3d1                 | Context, the month before, hints                 |
| `--border`                               | #dedfdb                 | #464d4d                 | Dividers; never the only sign of a control       |
| `--input`                                | #777e7d                 | #939f9f                 | The edge of a field, over 3:1 everywhere         |
| `--bar`, `--rail`                        | #576563, #e4e7e5        | #bac8c5, #434c4c        | A quantity, and its full length                  |
| `--brand`                                | #064673                 | #bfe2ff                 | Actions, links, focus                            |
| `--secondary`                            | #e9f2fa                 | #273947                 | A button at rest, a pointed-out line             |
| `--chosen`                               | #d5e9fb                 | #254357                 | What is selected or current                      |
| `--destructive`                          | #922439                 | #ffb9bc                 | Errors and removals only                         |
| `--tone-0`, `--tone-1`, `--tone-2`       | .46, .525, .59          | .75, .81, .87           | A Purpose's lightness; all use chroma .11        |

- **A Purpose's colour is worked out from its id** (`src/lib/purpose-tone.ts`): one of 360 hues at one of three lightnesses. Renaming, spending, adding and deleting change nothing, nothing is stored, and a Public Report cannot give away how many Purposes it leaves out. Two Purposes can look alike, which is accepted because the name is always beside the mark.
- The mark is a plain square, .7em. It is the only thing a Purpose's colour is used for besides its band in the ring. A Funding Source never has a mark, so the two dimensions cannot be taken for each other.
- Colour never ranks and never judges: spending more is not red and less is not green.
- What is chosen is filled, edged and heavier, and has a tick where there is room. What is unavailable is hollow with a dashed edge.
- Forced colours: bands, marks and bars are CanvasText with Canvas gaps, GrayText for an empty ring, Highlight for focus and selection.

## Light and dark

One button, named by what a tap gives: "Nền tối" or "Nền sáng". Untouched, a page follows the device, and choosing what the device already uses goes back to following it. There used to be a third choice, "Hệ thống", which meant nothing to a reader. The button stands beside the title on a report, under the group on the sign-in page, and first in the app's "Tuỳ chọn" menu, which stays open so that the change is seen.

## The ring

Only on Tổng quan. The report does not have one: there each share is a bar beside its figure, and nothing has to be explained.

- Drawn on a square of 360: radius 153, stroke 42, clockwise from noon in the order of the list. Positions come from cumulative whole đồng, so the arcs are exact and always close.
- A separator in the group's colour stands at each start. Each half of it narrows on its own beside a small share, so a thin band keeps its true size.
- Up to the first three bands of at least 9% carry their percentage. The list below names all of them, so a band too thin to touch loses nothing.
- A tap on a band goes to its line. The empty centre does nothing.
- After a step to another month the ring settles in 180ms, unless reduced motion is asked for. Nothing else on the page moves.

## Shares and comparisons

- Shares are whole numbers, or one decimal in a list of more than six. Near either end they keep two decimals, down to "<0,01%" and up to ">99,99%", because something that is there is never 0% and something that is not everything is never 100%. They need not add up to 100.
- The month before is compared under the same filters: which way and by how much, then what that whole month came to, each in its own words. From ten times up it says "gấp khoảng N lần" instead of a four-digit percentage. Two empty months are not compared, and neither is all time.

## Charts over time

- Calendar periods from the start of the filter to its end or today, the empty ones included, so equal steps are equal time. Bars start at zero and have no minimum.
- Up to seven periods are written out, a line each with name, bar and amount. More become columns with the peak and both ends named, and a button to every exact figure. A short chart has no such button, since the sheet would only repeat it.
- Weeks are named by their dates, never by a week number.

## Layout

- One change of shape, at `desk` (62rem): navigation moves from the bottom to the top, and screens go to two columns. Everything finer answers to its container. All in rem, so a reader who enlarges the text gets the phone's layout rather than a squeezed desktop.
- A dialog is a sheet from the bottom up to 36rem of window (`DIALOG_QUERY`).
- The order in the document is the order seen on a phone.
- A Public Report reads: the month and its total, what took the most, the two questions, spending over time, then every payment grouped by day, with the date staying in view.
- On a payment the Purpose and the Funding Source stand as bare values. The words "Mục đích chi" and "Nguồn tiền" are repeated only for assistive technology.
- Dates on a report are written in full, because the link may be opened days after it was sent. In the app "Hôm nay" and "Hôm qua" are fine.

## Forms and removals

- The amount comes first and is the largest thing in the form. Purposes and Funding Sources are three equal columns that never reorder, all in view, with nothing chosen for the user.
- The buttons stay at the foot of the sheet. "Lưu & nhập tiếp" keeps the day, the Purpose and the Funding Source.
- An entry that has been started is never dropped by a stray tap: leaving the sheet asks first (`useUnsavedGuard`), turning the phone keeps it, and while it is being saved the sheet stays. The browser's Back is not covered: it leaves the screen, and an edit with it.
- A removal is confirmed in a dialog that names what goes, with the focus on "Huỷ".
- After saving or removing, the focus goes back to the line it was about, or to the one that took its place.

## Wording

Say the thing, in the words a relative would use: "Chi nhiều nhất cho gì?", "Tiền dùng để làm gì?", "Tiền lấy từ đâu?", "Xem thêm (còn 12 khoản chi)". No abbreviations of money or time, and no arrow or icon that has to be decoded: on the report every control says what it does.
