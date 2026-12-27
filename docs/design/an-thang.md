# Ấn tháng ("the month's seal")

The design the UI follows. It was drawn as an HTML prototype on invented data and chosen over two alternatives; these are its rules, kept because the code alone cannot say which of them are deliberate. Token names here are the prototype's. In `src/styles/app.css`, `--paper` is `--background`, `--page` is `--card` and `--popover`, `--ink` is `--foreground`, `--muted` is `--muted-foreground`, `--rule` is `--border`, `--wash` is `--accent`, `--accent` is `--brand` and `--on` is `--brand-foreground`; the rest keep their names.

A month leaves two impressions around one number. The coloured bands tell where the money went, and the strokes outside record how often the book was opened to add a payment.
The flowers act as signatures. From the seal through a funding split to a single purchase, the same drawing identifies the same purpose.

## Type and ink

- Load only the Latin and Vietnamese variable upright WOFF2 subsets of Literata (Figure) and Manrope (Text). Preserve the unicode ranges, including U+20AB. Both Latin files contain `tnum`. Use tabular numerals throughout.
- Literata at 510–630 for the name, headings, notes and amounts. Sizes in rem are .9375–1 for rows, 1–1.125 for purpose lines, 1.125–1.375 for the month, 1.1875–1.25 for sections and 1.5–1.75 for Giao dịch. Tracking −.028em, −.038em for totals and −.05em for the brand.
- Seal total up to 2.375rem, ledger total up to 2.75rem on desktop and 3rem on phones. Fit to the available inline size and reduce for nine and ten digits. Keep amounts unbroken with a nonbreaking space before ₫, sized at .8em with a .75rem floor. Match the baseline.
- Manrope 500–800 for controls, source details, shares and time. .75rem for small metadata, .8125–.9375 for labels and controls, 1 for sheets. Body line height 1.55, headings 1.45, split lines 1.8. Keep the space above and below Vietnamese accents.
- Day puts the darkest iris on active words and keeps the add button light in the rail. At night a gold disc lights the primary action and warm paper ink carries the figures. A Purpose never uses the action token.
- Map the zero-based position in `purposes` to the matching `--pN` and `flowerPaths[N]`. Bind both to the persistent number in production. Use a new drawing for each additional identity. `--tone` aliases that colour locally.

| Token | Day | Night | Job, or the flower drawn in it |
|---|---|---|---|
| `--paper` | #faf6ff | #191427 | Lilac or aubergine sheet, also the cut through a coloured arc |
| `--page` | #fffdfd | #211a31 | Dialog, phone navigation, light add button, mark hover |
| `--cover` | #f1eafb | #171124 | Desktop binding behind the rail |
| `--ink` | #2b183e | #fff3e7 | Headings, notes, amounts, primary text |
| `--muted` | #655275 | #c9b7d6 | Labels, times, axes, dotted leaders, small-value marks |
| `--rule` | #d8c9e3 | #49395b | Hairlines, secondary circle outlines, borders |
| `--wash` | #e9dcfb | #36284b | Current location, active filters, hovered rows, selected readings |
| `--accent` | #6226a2 | #ffd28b | Interactive ink, focus, comparison in either direction, total on Giao dịch, star, count marks, peak and last month |
| `--foil` | #9261b0 | #c89967 | Fine strokes beside the star and light add outline |
| `--on` | #ffffff | #261836 | Lettering or icon on solid accent |
| `--bar` | #81639f | #b59ad9 | Other periods and earlier months |
| `--glow` | #fffdfd | #36244270 | Centre of the seal, fading to transparent at 68% |
| `--veil` | #24133766 | #0f081cc2 | Modal scrim, alpha in last byte |
| `--p0` | #7343ba | #c2a1ff | three open teardrops |
| `--p1` | #b03650 | #ffa28e | four open, notched petals |
| `--p2` | #2b61ad | #8bc4ff | five turning blades |
| `--p3` | #a52479 | #ff9bca | four diagonal hearts |
| `--p4` | #006d60 | #78daca | layered lotus |
| `--p5` | #ac411e | #ffb383 | tulip on a stem |
| `--p6` | #5757a6 | #abaeff | ten rays and a disc |
| `--p7` | #295379 | #97d3ef | leaf sprig |
| `--p8` | #9e390f | #f9b69e | six round petals and a disc |
| `--p9` | #286749 | #aada9d | hanging bellflower |
| `--p10` | #863d89 | #eda5ee | hollow pointed corolla |
| `--p11` | #046a85 | #83d6e9 | six lanceolate petals |
| `--p12` | #5d6920 | #ccda89 | four swept petals and a disc |
| `--p13` | #a02d3c | #ff91a5 | three curling petals |
| `--p14` | #5942aa | #a39aff | closed bud with sepals |
| `--p15` | #216a72 | #94ddd9 | asymmetric pierced blossom |
| `--p16` | #665476 | #d7c2de | eight pointed petals |

In forced colours use Canvas for paper cuts, CanvasText for bands, flowers and marks, LinkText and Highlight for emphasis, ButtonText for boundaries. Keep the knockouts, check, chevrons, underlines, selected outlines and dashed keyboard focus. Restrict colour adjustment overrides to the drawing.

## The seal

- Work in a 436 square centred at (218,218). Points in turns are `P(a,r) = (218 + r sin(2πa), 218 − r cos(2πa))`. Start at noon and follow the descending list clockwise.
- With total T, cumulative integer dong C before the line and amount X, draw from `a=C/T` to `(C+X)/T`, share `s=X/T`. Use a clockwise SVG arc, large-arc flag for s > .5, and circles for s = 1. Centre stroke r172 width 30, flanking strokes r151 and r193 width 2. Keep butt ends and identical angles on all three.
- The paper separator at each join runs from r149 to r195, width `min(2.5,240 × min(adjacent shares))`. No separator for a full circle. The fine circle at r144 bounds the inscription. No inner scale.
- Cut out an upright 32-unit flower at `P(a+s/2,172)` at .84 scale. For s < .025, use an ink flower at r124 and .88 scale. The k small shares form a tail of total share S. For j starting at 0, pin at `b=1−S/2+(j−(k−1)/2)×.042`, joined from `P(a+s/2,150)` to `P(b,137)`. Only the label moves.
- For N transactions, `L=N+.55×ceil(N/5)`. Stroke i starts at r199, angle `(i+.55×floor(i/5))/L`, for i=0…N−1. Each group starts with a long stroke (i divisible by 5, r214), the other ends are r208. Width 2.6, or 1.95 above 130 strokes. Grouping by five makes the count readable independently of amounts. The thin root circle has no scale.
- Tap any part of the seal to open the named lines. A transparent stroke 56 units wide follows each real arc. Tap a band or a pin to highlight and scroll to its matching link. The whole control takes one Tab, and all links are also in the ranking. Keep full names and money in the sheet. The drawing has a text equivalent.
- Show rounded whole percentages with `<1%` for positive shares below .01 and `>99%` above .99 but below 1. The printed percentages may not sum to 100. The integer amounts do.
- A month with no spending has no bands, flowers, count strokes or stroke key. Keep the thin inscription circle, 0 ₫ and count. Still show the real prior months. The comparison and daily average always follow the supplied month, including zero, equality and no comparison base.

## Pages and rhythm

- Use a .25rem spacing unit, .5rem inside controls, .625–.75rem between columns and 1–2rem between related groups. Hairlines are 1px. Use a 3px double rule before six months and below the sorting labels. Dotted lines run from a source to its right-aligned value.
- Default radii are .75rem for controls, 1.5rem for sheets, 2–3rem for pills and 50% for icon buttons. Rows stay square. Keep touch targets at least 44 CSS px. Standard focus is a .18rem accent outline. Hover shows wash, pressed adds an inset stroke, solid actions retain their fill.
- Breakpoints are in rem so the layout follows text size. At 76rem and wider, the fixed rail is 13rem. Between 54 and 76rem it is 6rem. Content is capped at 82rem with 1.5–3.5rem side padding. Below 54rem the brand and quiet menu move up, and an opaque full-width bottom bar holds navigation and the add disc. Reserve the safe inset, scroll padding and end space.
- Overview uses 44% for the seal column and 51% for the ranking. Keep the first column in view on tall desktops. The month control disables the future and announces changes. Its heading retains the month when a control is focused.
- Through six Purposes, show the first split if applicable and put six months immediately after the ranking. Above six, start compact and move six months below the seal, ahead of the ranking on phones. Each multi-source line has its own disclosure. Its name and amount link to Giao dịch with both month bounds and the Purpose. A single source needs no disclosure.
- On phones use a 38rem page cap and 22rem seal cap. Reduce gutters below 24rem. At narrow component widths (21 and 17rem) move long amounts and metadata to separate lines. Below 19.5rem of page width stack filters and separate the month controls. At enlarged type move the seal label and key outside. Below 14rem let dates and amounts wrap onto separate lines.
- Ledger desktop puts heading, total and filters beside the chart, above the ruled list. At 55rem of list width stack the two date fields, below 43rem move metadata under the note. Keep desktop sorting available when zoomed. Phone order is heading, sum, filters, chart, entries.
- Each row owns its grid and measures independently. At default size allow about 48px on desktop and 72px on phone. Move large payments and very long notes to separate lines on phones. Wrap short labels, constrain hostile text and open the ellipsis for the full record, Sửa and Xoá. In production use variable row measurements keyed by transaction ID.
- Time defaults to newest first. Sorting the same column reverses direction. Combine both independent filters and inclusive month bounds before summing. A selection applies directly. The date sheet supports open ends and resets, moving the opposite bound if crossed. Reflect the filters and the month in the URL; the order and the chart's unit belong to the screen. The ledger also sorts by Purpose and by Funding Source, as the table before it did, and the date sheet keeps its ready-made ranges.
- Keep unstarted and filtered-empty ledgers distinct. The latter offers a clear action and returns focus to the range. Sáng and Tối override the system, Hệ thống removes the override. Keep the menu trigger quiet and separate Đăng xuất with a rule. Confirmation focuses Huỷ and fills Đăng xuất. Escape, backdrop and close restore focus, including after a redraw.

## Forms, lists and notices

- A field is a visible Manrope label over a ruled input. The rule turns to the action colour on focus and to the error colour with its message below. The amount is the largest thing in the form, in Literata.
- Purpose and Funding Source are lists of rows, open in the form with nothing chosen for the user. A Purpose shows its flower in its own colour. A Funding Source never has a flower, so the two questions cannot be mistaken for each other.
- One solid button commits. It stays at the foot of the sheet while the fields scroll under it, with the safe inset below. “Lưu & nhập tiếp” keeps the day, the Purpose and the Funding Source, and clears the note and the amount.
- Mục đích, Nguồn tiền and Link chia sẻ are ruled lists under underlined tabs, each row with its actions spelled out in words. A share link shows its state in words beside the switch, the flowers it covers and its address with a copy button.
- A removal is asked for in a sheet that names what goes, with a solid destructive button and focus on Huỷ. A refusal is explained in the same sheet.
- Notices hang from the top edge, clear of the save bar and the navigation. An icon and words carry the meaning, the colour only repeats it.
- Login is the cover of the book: the crest, the name and two fields. Missing, failed and offline pages share one layout: what happened, what to do, one way out.

## The Public Report

- Read by whoever was sent the link, often on a phone and not by choice. No text under 1.0625rem, no control under 3rem, and every control on the page says what it does in words. `PublicShell` sets the size; a sheet is outside it and sets its own. The cross that closes a sheet stays as it is everywhere.
- The seal stays out. The total, each share and its Funding split are read together, without learning what a band or a stroke means. The flowers stay, beside the names.
- One column up to 60rem of page: the month and its total, the ranking, the two questions with the chart, then every payment. Wider, the ranking stands beside the rest.
- Up to six Purposes show their Funding split at once. Past six each has “Nguồn tiền” to open it.
- Choosing an answer further down takes the reader back up to the new total. Over all time there is no month to step through, only the way back to one.
- Dates are written in full, because the link may be opened days after it was sent. The theme choice waits in the footer.

## Charts and motion

- Six horizontal bars share a left origin. Length is available width × total / largest of the six, or zero for an empty series. Print the exact figure beside each. The last month is thicker, bold and accented. Every prior month stays visible even when the last one dwarfs it.
- On Giao dịch build contiguous calendar periods, including empty ones, from the first of the starting month to the inclusive end. An open range uses the first ledger month and today. Use ISO week years and Monday starts. Only include dates inside the filter.
- Every period gets equal width. Bar height is chart height × sum / peak with a zero baseline and no minimum. A separate dot below the axis flags positive values below 2% of the peak. It conveys presence only. For more than 72 periods, use fractional SVG rectangles in a viewBox of width 10n and height 100, each rectangle 8 units wide.
- Label up to four tips directly with short axis values where space permits. Otherwise print the period count and exact peak above the drawing, plus end labels and intermediate dates when space permits. The entire range, including 210 days, stays in view. A single button opens all exact values in order, highlighting the touched interval. Weekly readings include clipped dates. Tab goes straight on to sorting or the first row.
- No arrival delay. On stepping backward or forward, replace the data immediately. Rotate the new seal from −18° or +18°, at .965 scale and .68 opacity, to its resting position. Centre the outer groups in the SVG viewBox and translate their children. The bands settle in 460ms and the count in 620ms. Keep the words still. A sheet rises .75rem in 180ms. All use cubic-bezier(.22,.7,.22,1). Reduced motion goes straight to rest.

## Wording and continuation

- Preserve the original headings and comparison phrases. Replace the repeated count and “38 khoản chi trong tháng” with “38 khoản chi”. Add “1 vạch ngoài = 1 khoản chi”. Use “Mục đích chi” and “Nguồn tiền” in place of the two filter questions. Show active values on the buttons and “Tất cả” inside the lists.
- Range copy is “Thời gian”, “Tất cả thời gian”, “Từ”, “Đến”, “Áp dụng”. Collapse matching bounds to “12/2026”. Use “Không có giao dịch phù hợp” with “Xoá bộ lọc (hiện tất cả)” when filtering misses. The true empty states retain the supplied sentences.
- Desktop labels are “Thời gian”, “Ghi chú”, “Mục đích chi”, “Nguồn tiền”, “Số tiền”. Keep “Hôm nay”, “Hôm qua” and “Không có ghi chú”. The row sheet spells out “Sửa” and “Xoá”. The quiet menu adds “Giao diện”, “Đăng xuất?”, “Huỷ” and “Đóng”.
- Use “07/2026” for monthly labels. Short values use “k”, “M”, “tỷ”. Dense axes add “{n} ngày/tuần/tháng/năm”, “Cao nhất {kỳ} {số tiền}” or “0 ₫”, and “Có chi dưới 2% mức cao nhất” when needed. The exact weekly sheet uses “T49 · 01/12 – 06/12”.
- Accessible labels include “Đến nội dung chính”, “Điều hướng”, “Giao diện và đăng xuất”, “Tỷ lệ theo mục đích chi”, “Nguồn tiền, {tên}”, “Khoảng thời gian”, “tăng dần”, “giảm dần”, and “Sửa, Xoá, {ghi chú}, {số tiền}”.
- Forms use Literata headings and amounts, visible Manrope labels, lined fields and a single solid commit button. Settings use the same quiet rows, checks and grouped actions.
- The hardest part is separating three coordinate systems in the seal. Amounts fix the arcs, available space fixes the tiny labels and count alone fixes the outside marks. Keep one stable Purpose identifier through drawing, sheet, links, reordered rows and interrupted transitions.
