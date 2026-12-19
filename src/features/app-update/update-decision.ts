/**
 * What to do when the server turns out to run another version than this page.
 *
 * Reloading is the right answer only when nothing the admin is doing can be
 * lost or wiped: an open sheet holds a half-filled form, an inline form on a
 * Manage page may hold a typed name (drafts are not persisted anywhere), and a
 * mutation in flight would be cut off — or, worse, its "saved" toast wiped.
 * Otherwise ask, and never retry on the user's behalf.
 */
export type UpdateAction = "reload" | "toast";

export function decideUpdateAction(state: {
  /** A sheet, dialog or popover is mounted. */
  modalOpen: boolean;
  /** A form on the page holds something the admin typed or ticked. */
  typedInput: boolean;
  /** `queryClient.isMutating()`. */
  mutating: number;
}): UpdateAction {
  return state.modalOpen || state.typedInput || state.mutating > 0
    ? "toast"
    : "reload";
}

const POPUP = '[role="dialog"], [role="alertdialog"]';

/**
 * Base UI toasts render a `role="dialog"` root too. A leftover "saved" toast is
 * nothing to lose, so anything inside the toast viewport does not count.
 */
const TOAST_VIEWPORT = '[data-slot="toast-viewport"]';

/**
 * Base UI mounts a Dialog, AlertDialog, Drawer or Popover popup with
 * `role="dialog"`/`"alertdialog"` while it is open (and during its exit
 * animation) and unmounts it afterwards; nothing in this app uses
 * `keepMounted`. Asking the DOM beats a registry that `ResponsiveModal` and
 * `ConfirmDialog` would have to report into: it also covers the Popover-based
 * month picker and any dialog added later, with no code to forget. It errs the
 * safe way — a popup still animating out counts as open and gets the toast.
 */
export function isModalOpen(root: ParentNode = document): boolean {
  return Array.from(root.querySelectorAll(POPUP)).some(
    (popup) => popup.closest(TOAST_VIEWPORT) === null
  );
}

const TEXT_FIELD =
  'form input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]), form textarea';

/**
 * The Manage pages' create forms (Purposes, Funding Sources, Share Links) sit
 * inline on the page, not in a sheet, and start empty — so any text in a form
 * field, or a ticked Base UI checkbox (`aria-checked`), is the admin's own
 * input. Edit forms open in a sheet and are already covered by `isModalOpen`.
 * A form that ever starts pre-filled would only turn a reload into the toast,
 * which is the safe direction.
 */
export function hasTypedInput(root: ParentNode = document): boolean {
  const fields = root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
    TEXT_FIELD
  );
  if (Array.from(fields).some((field) => field.value !== "")) return true;
  return (
    root.querySelector(
      'form [aria-checked="true"], form input[type="checkbox"]:checked'
    ) !== null
  );
}
