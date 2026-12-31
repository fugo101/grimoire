# Sổ trên máy ("the ledger on the phone")

The design the UI follows. It was drawn as an HTML prototype on invented data and approved; these are its rules, kept because the code alone cannot say which of them are deliberate. Names are the ones in `src/styles/app.css`.

It replaced "Ấn tháng" (2.9.0), which its owner found handsome but too whimsical: the people who open a Share Link are older relatives who did not choose this app. So: no illustrations, no decorative type, nothing to learn before reading a number, and the same look in the app and on the Public Report.

White groups sit on warm grey. One blue means "you can act on this". A quantity is a neutral bar. Everything else is text.

Since then its owner asked for Apple's floating look, so what you act through is now glass (see [Glass](#glass)). What you read did not change: figures, lists, charts and groups stay on solid ground.

## Type and spacing

- Inter, upright variable, in the Latin and Vietnamese subsets with their Unicode ranges (₫ is in the second). Figures are tabular on the page and in every amount, while liqui's own labels keep its proportional ones. A full amount never breaks across lines, and headline amounts are sized by their container so that they always fit (`HeadlineAmount`).
- Weight carries the hierarchy: 400 for context, 500–550 for notes and values, 650–675 for names, amounts and headings, 715 for a headline total. Controls and labels have liqui's own 500, and a question answered by choosing its 700.
- The app and the Public Report have the same sizes. What differs on the report is words, layout and calm: `CloseInWords` and `data-reader` are for that. See [Size](#size).
- A group's corner is 1.375rem (`rounded-card`, part of `panel`). Every control and sheet has the radius liqui gives it; a button's 14px at 36px of height comes out as a capsule in Chromium and as a round corner in Safari, which is liqui's own doing. Marks and bars are square. Rules are 1px.
- Only what floats casts a shadow, and it is liqui's. Groups lie flat on the page.
- Group padding is `--inset`, and titles, dividers, labels and amounts all line up on it. Amounts share one right edge down the page.

## Size

**The usual size is liqui's.** A button is 36px tall with a 13px label, and fields, choices, switches, tabs, dialogs and sheets have liqui's measures too, all written in rem. The text of the page keeps its own scale: 1rem, and `--small` (.875rem) for what is beside it.

**Whoever has large text on in their phone gets everything larger.** The root's font size carries text, controls, icons, gaps and switches together, up to twice the size. There is no setting of our own: the people who need it have already told their phone, and nobody else is given large controls they did not ask for. An earlier version enlarged every control for everyone, and the report once more; that is gone. Smaller text is followed too. An Android phone can change it with the page in view, so `useRootScale` watches the size of 1rem itself.

- _Android_: `<meta name="text-scale" content="scale">`. Chrome then scales the root itself, so **nothing of ours may set a font size on `<html>`**, nor use `env(preferred-text-scale)` beside it, which would count twice.
- _iPhone and iPad_: Safari has no such tag, so `src/lib/text-size.ts` measures the phone's own body text (17px by default) before the first paint, and again on coming back to the page. A Mac is left alone. Without JavaScript the page has its usual size.
- liqui's corners are numbers of px. `Providers` multiplies them through its theme (`radiusScale`), and the switch's lens takes its geometry from the same number, so a capsule stays one at every size.

**What a control may not go under, whatever it looks like.** On a touch screen it takes taps over 44px: the `tap` utility reaches past the edge unseen, so two such controls stand at least `--apart` apart: .5rem, and more once small text has made them smaller. Text typed in a field, and a native select's, is 16px or more there, under which iOS zooms the page. The line it stands on leaves room for the marks of an "Ẫ", which a field would cut off.

**Checking it.** `font-size` on `<html>` at 118, 135 and 200% is what an iPhone gets at three of its steps. DevTools' "Emulate OS text scale" is Android's. Look at 390 and 320px, and at a form with the keyboard up. Where that leaves no room for one field above the buttons, fields and buttons scroll as one (`SheetFields`).

## Colour

| Token                                    | Light                   | Dark                    | Job                                              |
| ---------------------------------------- | ----------------------- | ----------------------- | ------------------------------------------------ |
| `--background`                           | #f2f1ee                 | #141617                 | The page, and the browser's own bars             |
| `--card`, `--popover`                    | #ffffff                 | #222627                 | Groups, gaps in the ring                         |
| `--foreground`                           | #202423                 | #f8f9f8                 | Text and figures                                 |
| `--muted-foreground`                     | #474d4c                 | #ced3d1                 | Context, the month before, hints                 |
| `--border`                               | #dedfdb                 | #464d4d                 | Dividers; never the only sign of a control       |
| `--input`                                | #777e7d                 | #939f9f                 | The edge of a field or a choice, over 3:1        |
| `--placeholder`                          | #535a59                 | #b3bbb9                 | An example in a field: lighter than an entry, and never bold. Figures that are out of date |
| `--bar`, `--rail`                        | #576563, #e4e7e5        | #bac8c5, #434c4c        | A quantity and its full length                  |
| `--brand`                                | #064673                 | #bfe2ff                 | Actions, links, focus                            |
| `--secondary`                            | #e9f2fa                 | #273947                 | A pointed-out line, a word on what just happened |
| `--chosen`                               | #d5e9fb                 | #254357                 | The current line of a chart's sheet              |
| `--destructive`                          | #922439                 | #ffb9bc                 | Errors and removals only; on glass `--lq-danger-text` |
| `--tone-0`, `--tone-1`, `--tone-2`       | .46, .525, .59          | .75, .81, .87           | A Purpose's lightness; all use chroma .11        |

- **A Purpose's colour is worked out from its id** (`src/lib/purpose-tone.ts`): one of 360 hues at one of three lightnesses. Renaming, spending, adding and deleting change nothing, nothing is stored, and a Public Report cannot give away how many Purposes it leaves out. Two Purposes can look alike, which is accepted because the name is always beside the mark.
- The mark is a plain square, .7em. It is the only thing a Purpose's colour is used for besides its band in the ring. A Funding Source never has a mark, so the two dimensions cannot be taken for each other.
- Colour never ranks and never judges: spending more is not red and less is not green.
- What is chosen is filled with the accent, as liqui's Toggle is. In a list where one line is always chosen it also has a tick. What is unavailable is at half strength.
- Forced colours: bands, marks and bars are CanvasText with Canvas gaps, GrayText for an empty ring, Highlight for focus and selection.

## Glass

The material is [liqui](https://github.com/leefanv/liqui-design) (MIT). Its kernel, `@liqui-design/glass`, is a dependency; its components are source copied into `src/components/ui`.

**liqui leads.** Its anatomy, optics, rims, shadows and motion stay as it wrote them, and we change it only by what it offers: the `--lq-*` tokens, `glass`, `variant` and `size`, `contentClassName`. No border, fill, ring, shadow or radius of ours goes on one of its surfaces. An earlier version dressed our own controls to look like glass, at 82 to 95% density, and none of it looked like liqui.

**What is glass.** liqui draws Apple's line and so do we: glass is for a surface you act _through_, a solid fill is for a control that _carries a value_ or is _the_ action.

| Glass that filters what is behind it                                  | Clear glass, which filters nothing       | Solid                                                         |
| --------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------- |
| The bar, sheets, dialogs, notices                                     | A button on a group, a select's trigger  | "+", and the one main button of a screen or sheet (`accent`)  |
| A button on a sheet or a dialog                                       | Text fields                              | The button that removes (`danger`)                            |
| The day's heading on a report, only while its payments pass under it  | The highlight of the management tabs     | Choice tiles, a switch's track, groups, lists, figures        |
| The lens of the bar's highlight and of a switch's thumb               | Any button that is on, or stands in a list of them |                                                     |

- A button finds out where it lies. On a flat group there is nothing to bend, so it is clear, with a thin tint of the accent to be seen by (`FLAT_TINT`). On a sheet or a dialog, which say so through the `OnGlass` context, it is liqui's own. Pass `glass={{ material: "clear" }}` to many that stand together on a sheet, as `ChoiceSheet` does.
- A glass button is a `div role="button"`: its layers may not stand in a `<button>`. What submits a form is therefore `accent`, a real one, and a Base UI trigger or close takes its button through `buttonRender()`.
- A sheet's buttons lie straight on its glass. The fields scroll above them and never beneath (`SheetFields`, `SaveBar`), since hiding them would take a solid strip.
- The bar and "+" are away while a sheet is open: "+" shone through its foot as a blue patch under the last button.
- The strongest signs on a screen are still "+" and what is current. What is pressed or chosen is the solid accent, on clear glass: in the other material the kernel thins every tint to 66%.
- The report is calmer than the app: it has no bar, and its day heading is a plain line until it is needed.

**Where it is set.** The fourteen tokens come from liqui's own `tokens.css`, and `app.css` changes those that are ours: accent, danger and text, the edge of a field, and in the light the density of the tint, by as much as words on a sheet need. The worst case is the form over Giao dịch, with a chosen, solid button behind a red error: at .58 and .36 it came to 3.50:1, and at .64 and .44 it passes with `--lq-danger-text`. The question above an error stays in the colour of text, as liqui's label does. Blur, radius and bend are constants at the top of each component.

**What each browser shows.** Chromium bends the page at the edge of a surface. Safari and Firefox cannot, because they do not run an SVG filter in `backdrop-filter` (WebKit bug 245510): there it is frosted, with the same tint and rim. Chromium also evens out the light behind a surface, so the bar is greyer there. So judge the look in Safari, where the readers are, and never let legibility rest on the bend.

**Performance.** A live filter has to earn its place: only a handful on a screen, none in a list's rows, none on a button that lies on a group, nothing running while the page is still. The day headings are watched by the browser's own `IntersectionObserver` and only the stuck one has a filter. The one exception is the lens in the thumb of each share link's switch, in Chromium only: it is what liqui's switch is, and links are few. A sheet takes a new height in one step, as when the keyboard opens, because the kernel draws its maps anew for every size it is given. Never put `opacity`, `filter`, `mask` or `clip-path` on a `LiquiGlass` or on what holds it: the blur then sees nothing. A dialog fades as it opens, as liqui has it, and has its blur once it is there.

**When glass is not wanted.** Under `prefers-reduced-transparency`, `prefers-contrast: more` or forced colours, and where a browser cannot blur, the same shapes are solid with a plain outline. Reduced motion stops what moves. Print drops the glass, and is the light theme's whatever the screen shows: `.dark` in `app.css` is not for paper. The server's HTML already looks right, since the kernel only measures and adds the bend after mounting.

**Legibility.** Text on glass is at least 4.5:1, and a sign or a field's edge 3:1, over what the app can really put under it (its pages, a dimmed page behind a sheet, a solid blue button, the ring's colours), in both themes and in Chromium and Safari. Change a density only with that measured again.

**Where ours differ from liqui's.** Everything else is meant to equal its file, so a difference that is not here is a mistake.

| Where                     | What is different                                                        | Why                                                                                        |
| ------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| All                       | Measures in rem; an unseen 44px for a finger; long words wrap            | Large text in the phone's settings, and names that people type                             |
| Solid fills               | Their words are `--brand-foreground`, not white                          | The dark theme's accent is pale: white on it is 1.3:1                                      |
| Focus                     | The ring is the whole accent, not 50% of it, and is drawn on solid ones too | 50% is 2.7:1 on white and 70% was as low as 2.1:1 on a sheet, and liqui's own class for a solid button showed none |
| `button`                  | Clear on a group; `icon` and `dock` sizes; `chosen`, `removes`; a link; busy does not fade or change size (in the payment form the spinner takes the words' place), and what is unavailable but has the focus fades its words only | Above; round buttons, "+", filters, and links that stay links                              |
| `input`, `radio-group`    | An edge of 3:1, and a stronger one when invalid; a tile is the radio     | White on white has no edge; one tap per answer                                             |
| `input`                   | A placeholder has a colour of its own                                    | In liqui's dim, which has to be dark here, an example passed for an entry                  |
| `input`, `native-select`  | 16px text on a touch screen, a taller line in the same height            | iOS zooms under 16px, and a field cuts the marks of "Ẫ"                                    |
| `native-select`           | A real `<select>` in liqui's trigger                                     | The phone's own picker                                                                     |
| `switch`                  | A darker grey when off, a deeper blue when on in the dark theme          | A sign has to be 3:1, and the thumb is white                                               |
| `tab-bar`                 | Links with words only, at 13px; solid and attached for very large text   | No icon to decode                                                                          |
| `tab-bar`                 | The highlight waits on the tapped link, from the finger's lift until the screen changes | A tab changes at once, a route does not; on an iPhone the click comes late, and the highlight went back meanwhile |
| `tab-bar`, light          | The highlight is a wash of the accent with an edge, not white            | On a white page Safari showed it at 1.04:1, and our navy word tells it less than liqui's bright blue |
| `tabs`                    | Links as wide as their words, not equal; the indicator stands behind the current one, and is clear | Thirds of a phone would break the longest name; it is in the server's HTML; in the other material Chromium hardly shows it on the groove   |
| `drawer` | The swipe is written as `transform`, not `translate` | Base UI writes an inline `transform` during a drag, and the two add up |
| `alert-dialog` | A scrim of its own (`forceRender`), and it stands above an open sheet | A question over a sheet read as part of the sheet |
| `dialog` | No padding of its own | A form scrolls between the title and the buttons, so each part has its own |
| `drawer` | From the bottom only; a close button; as tall as the screen less 6rem, not 85%; the keyboard and the safe area | A swipe alone is not something to discover, and the form has to fit (ADR-0007) |
| `drawer`, `dialog`, `alert-dialog` | Narrower padding on a 320px phone (`--sheet`); what is long scrolls above the buttons | Room for the words, and buttons that stay in reach |
| `toast` | From the top, and an error's title in red | The bar and a sheet's buttons are at the bottom |

**Taking a newer liqui.**

1. Read the changelog of `@liqui-design/glass`, raise the exact version in `package.json`, and look at every surface in Safari and Chromium, light and dark. Our overrides in `app.css` name the kernel's own classes (`.liqui-glass__tint`, `.liqui-glass__content`) and rely on its writing the tint's opacity inline, so check that both are still so.
2. The copied components are not updated by a command, and running the shadcn CLI over them would undo the table above. Compare the files in liqui's `apps/www/registry/liqui/ui` before and after, and carry the change over by hand. What we copied was that of 0.8.0.
3. Measure legibility again if a tint, a blur or a dim changed.

**Rejected.**

- _Real refraction on an iPhone._ Safari can only be made to bend a copy of the page, or a redrawing of it. In a trial that made text collide, broke contrast or made the phone work many times harder.
- _Other libraries._ The one that does bend in Safari sits on a beta UI kit and had an open report of high GPU use; others had gone quiet. liqui is released steadily, is built on the Base UI we already use, draws nothing per frame and leaves its source in our hands.
- _CSS alone._ It came close, but a maintained library was asked for, and it brings the bent edge and the lit rim.

## Light and dark

One button, named by what a tap gives: "Nền tối" or "Nền sáng". Untouched, a page follows the device, and choosing what the device already uses goes back to following it. There used to be a third choice, "Hệ thống", which meant nothing to a reader. The button stands beside the title on a report, under the group on the sign-in page, and first in the app's "Tuỳ chọn" menu, which stays open so that the change is seen.

## The ring

Only on Tổng quan. The report does not have one: there each share is a bar beside its figure, and nothing has to be explained.

- Drawn on a square of 360: radius 153, stroke 42, clockwise from noon in the order of the list. Positions come from cumulative whole đồng, so the arcs are exact and always close.
- A separator in the group's colour stands at each start. Each half of it narrows on its own beside a small share, so a thin band keeps its true size.
- Up to the first three bands of at least 9% carry their percentage. The list below names all of them, so a band too thin to touch loses nothing.
- A tap on a band goes to its line. The empty centre does nothing.
- After a step to another month the ring settles in 180ms, unless reduced motion is asked for. Nothing else on the page moves.

## Waiting

- What was tapped answers at once: the month's name, the filter, the tab. Its figures follow.
- Figures that are not the answer yet stay where they are, so nothing jumps, in the colour of `--placeholder` (`outdated` in `app.css`). That is above 4.5:1, which fading is not. After 0.3 s the words above the total read "Đang tải…".
- A screen opened before its figures are there stands in its own shape: its real headings, buttons and months, and a still bar (`Skeleton`, in `--rail`) wherever a name or a figure will be. The bars use the grid of what they stand for, so nothing moves when it comes. Giao dịch is a guess past its first rows, and so is how many Purposes a month has. They neither pulse nor shimmer.
- That is the exception: the figures every tab opens with are fetched as soon as the app is open.
- Never leave a figure in full colour under a month it is not of, or after a save that changed it ([ADR-0009](../adr/0009-screens-are-drawn-from-the-client-cache.md)).
- A wait of more than 5 s is put down to the network, in the words above the total for figures and beside the button for a save. No connection and a failed read get a group of their own at the head of the screen, with "Thử lại": in the page and not over it, or it would cover the month on a phone. The screen stays as it was: an error page is only for what cannot be drawn.
- A sheet closes as soon as the server has confirmed, never before. What is behind it is then marked until it has been fetched again, and a deleted line is gone at once. A question that is waiting for its answer cannot be closed.
- Signing in and out stay busy until the next screen is there.
- On a report two quick taps on a month button are one step. On Tổng quan they are two.
- Moving between screens has no effect of its own.

## Shares and comparisons

- Shares are whole numbers, or one decimal in a list of more than six. Near either end they keep two decimals, down to "<0,01%" and up to ">99,99%", because something that is there is never 0% and something that is not everything is never 100%. They need not add up to 100.
- The month before is compared under the same filters: which way and by how much, then what that whole month came to, each in its own words. From ten times up it says "gấp khoảng N lần" instead of a four-digit percentage. Two empty months are not compared, and neither is all time.

## Charts over time

- Calendar periods from the start of the filter to its end or today, the empty ones included, so equal steps are equal time. Bars start at zero and have no minimum.
- Up to seven periods are written out, a line each with name, bar and amount. More become columns with the peak and both ends named, and a button to every exact figure. A short chart has no such button, since the sheet would only repeat it.
- Weeks are named by their dates, never by a week number.

## Layout

- One change of shape, at `desk` (62rem): navigation moves from a bar floating at the bottom to the top, where it stands in the page, and screens go to two columns. Everything finer answers to its container. All in rem. Containers follow the text size on every device, so large text gets the roomier layout; the two window widths follow only the browser's own setting and Android's, not what we set for an iPhone.
- A dialog is a sheet from the bottom up to 36rem of window (`DIALOG_QUERY`). The sheet floats .75rem off the screen's edges with all four corners round.
- The order in the document is the order seen on a phone.
- A Public Report reads: the month and its total, what took the most, the two questions, spending over time, then every payment grouped by day, with the date staying in view on a strip of glass.
- On a payment the Purpose and the Funding Source stand as bare values. The words "Mục đích chi" and "Nguồn tiền" are repeated only for assistive technology.
- A Public Report also says when each payment was entered, always with the words "Nhập lúc", since the bare time in front is the payment's own. The day is added when it is another one.
- Dates on a report are written in full, because the link may be opened days after it was sent. In the app "Hôm nay" and "Hôm qua" are fine.

## Forms and removals

- The amount comes first and is the largest thing in the form. Purposes and Funding Sources are three equal columns that never reorder, all in view, with nothing chosen for the user.
- The buttons stay at the foot of the sheet. "Lưu & nhập tiếp" keeps the day, the Purpose and the Funding Source.
- An entry that has been started is never dropped by a stray tap: leaving the sheet asks first (`useUnsavedGuard`), turning the phone keeps it, and while it is being saved the sheet stays. The browser's Back is not covered: it leaves the screen, and an edit with it.
- A removal is confirmed in a dialog that names what goes, with the focus on "Huỷ".
- After saving or removing, the focus goes back to the line it was about, or to the one that took its place.

## Wording

Say the thing, in the words a relative would use: "Chi nhiều nhất cho gì?", "Tiền dùng để làm gì?", "Tiền lấy từ đâu?", "Xem thêm (còn 12 khoản chi)". No abbreviations of money or time, and no arrow or icon that has to be decoded: on the report every control says what it does.
