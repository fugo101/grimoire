/**
 * Moves to the first field a submit was refused for. A form's save bar is
 * always in reach, so the field it complains about can be scrolled out of
 * sight. Waits a frame: the errors are marked by the render that follows.
 */
export function focusFirstInvalid(form: HTMLFormElement | null) {
  requestAnimationFrame(() => {
    const field = form?.querySelector<HTMLElement>("[aria-invalid=true]");
    if (!field) return;
    // A radio group is marked as a whole, and it is its first radio that
    // takes the focus.
    const target = field.querySelector<HTMLElement>("[role=radio]") ?? field;
    target.focus({ preventScroll: true });
    field.scrollIntoView({ block: "center" });
  });
}
