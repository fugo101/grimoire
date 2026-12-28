# Replace vaul with Base UI Drawer

Date: 2026-12-11

## Status

Accepted.

## Context

On iOS the Transaction sheet jerks when the keyboard closes, when focus moves between the numeric amount keypad and the text keyboard for the note, and when tapping a Purpose or Funding Source chip blurs a field.

On every visual viewport resize, vaul rewrote the sheet's `bottom` and `height` in one frame. Its CSS transitioned only `transform`. The keyboard-open flag toggled on any viewport change over 60px, so it could drift and make the resize handler bail out, leaving the sheet stranded high. Taps on the sheet's content also tore down and rebuilt the iOS scroll lock.

PR #21 turned off vaul's input repositioning, which let the browser pan the fixed sheet and sometimes leave it stranded high after the keyboard closed. Turning repositioning off again would bring back that failure. iOS Safari lacks support for `interactive-widget`.

## Decision

Use shadcn's base-nova Drawer, now built on Base UI, and remove vaul. Wrap the mobile sheet in `Drawer.VirtualKeyboardProvider` so Base UI can scroll focused fields into view. Clear the space below the form's scroll body by the reported keyboard inset. Exclude the scroll body from swipe dismissal so scrolling and tapping chips leave the sheet open.

## Considered options

- **Patch vaul.** Restricting swipe to the handle and fixing the keyboard flag would address gesture interference and flag drift. The single-frame snap would remain, and we would carry a patch to a third-party library.
- **Move the Transaction form to a full-screen route.** This is the most robust option because it takes the sheet out of keyboard handling. It also gives up the sheet interaction, so keep it as the fallback if the form still jerks on a real iPhone.

## Consequences

- The clearance was animated at first. Since the sheet became glass (2026-12-28) it is made in one step: the material draws itself anew for every height, which made frames of up to 175ms on a slowed-down CPU.
- The project has one fewer library exception.
- Swipe dismissal starts from the handle or the header.
- Confirm keyboard transitions, focus, and chip taps on a real iPhone in Safari and in the installed app.
- A field must not be focused while the sheet is still sliding in. On an iPhone, the amount field's `autoFocus` fired mid-slide, iOS panned the page to reveal the field, and the sheet's top stayed off screen once the slide ended. The form now focuses it with `preventScroll` from a layout effect, which still runs inside the opening tap, so the keyboard comes up. Moving between fields, tapping chips with the keyboard open, and closing the keyboard were checked on the same device and stayed put.
