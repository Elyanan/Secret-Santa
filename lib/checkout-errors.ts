/**
 * Maps server-side checkout error codes (raised by the create_order RPC and
 * the receipt upload route) to friendly, actionable customer messages.
 */
export interface CheckoutErrorInfo {
  code: string;
  message: string;
  /** Product id when a specific item is no longer available. */
  productId?: string;
  /** Authoritative total when prices changed. */
  serverTotal?: number;
}

const MESSAGES: Record<string, string> = {
  ordering_closed:
    "Ordering is currently paused. Please check back soon. This website has not charged you.",
  payment_method_unavailable:
    "That payment method is not available right now. Please choose another one.",
  invalid_grade: "Please select a grade between 9 and 12.",
  invalid_purchaser: "Please check your full name.",
  invalid_phone: "Please enter a valid Ethiopian phone number.",
  section_required: "Please enter your section.",
  invalid_section: "Please check your section (40 characters at most).",
  message_too_long: "Your gift message is a little long. Please shorten it.",
  receipt_required: "Please attach your payment receipt.",
  receipt_not_found: "Your receipt didn't upload correctly. Please attach it again.",
  receipt_already_used:
    "This receipt is already attached to another order. Please upload your own receipt.",
  empty_cart: "Your cart is empty.",
  too_many_items: "That's a lot of gifts! Please split them into smaller orders.",
  invalid_quantity: "Please check the quantities in your cart.",
  product_unavailable:
    "One of your gifts is no longer available. We've removed it from your cart. Please review your order.",
  rate_limited:
    "Too many orders were placed from this phone number just now. Please wait a few minutes and try again.",
  total_mismatch:
    "Prices have changed since you started checking out. Please review the updated total before paying.",
  gift_wrap_unavailable:
    "Gift wrapping has just become unavailable, so we've removed it. Please check your new total.",
  upload_too_large: "Your receipt file is too large (maximum 4 MB).",
  upload_invalid_type: "Please upload a JPG, PNG or PDF receipt.",
  upload_rate_limited: "Too many uploads. Please wait a minute and try again.",
  upload_failed: "We couldn't upload your receipt. Please check your connection and try again.",
};

/** True when the server definitely refused, so nothing was created. */
export function isKnownCheckoutError(code: string): boolean {
  return code in MESSAGES;
}

export function parseCheckoutError(raw: string | undefined | null): CheckoutErrorInfo {
  const text = (raw ?? "").trim();
  const [code, detail] = text.split(":").map((s) => s.trim());
  const info: CheckoutErrorInfo = {
    code: code || "unknown",
    message:
      MESSAGES[code] ??
      "Something went wrong while placing your order. Please try again in a moment.",
  };
  if (code === "product_unavailable" && detail) info.productId = detail;
  if (code === "total_mismatch" && detail && /^\d+$/.test(detail)) {
    info.serverTotal = Number(detail);
  }
  return info;
}
