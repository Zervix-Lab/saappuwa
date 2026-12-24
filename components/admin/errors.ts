/** Admin UI is English-only (used by the Saappuwa team). */
const MESSAGES: Record<string, string> = {
  not_found: "Not found. It may have been deleted.",
  already_reviewed: "Someone already reviewed this payment. Refresh to see the result.",
  reason_required: "Please write a reason (at least 3 characters).",
  stall_missing: "This payment's shop or plan no longer exists, so it can't be approved.",
  already_suspended: "This shop is already suspended.",
  not_suspended: "This shop isn't suspended.",
  confirm_mismatch: "The shop link you typed doesn't match.",
  name_taken: "A plan with that name already exists.",
  plan_in_use: "This plan has payments or shops. Deactivate it instead of deleting.",
  invalid: "Please check the form.",
  unauthorized: "You don't have permission for that.",
  generic: "Something went wrong. Please try again.",
};

export const adminErr = (code: string) => MESSAGES[code] ?? MESSAGES.generic;
