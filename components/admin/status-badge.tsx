import type { FulfillmentStatus, PaymentStatus } from "@/lib/types";
import { Badge } from "@/components/ui/badge";

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const tone =
    status === "Confirmed"
      ? "success"
      : status === "Rejected"
        ? "cranberry"
        : "warning";
  return <Badge tone={tone}>{status}</Badge>;
}

const fulfillmentTones: Record<
  FulfillmentStatus,
  "warning" | "cranberry" | "forest" | "champagne" | "success" | "muted"
> = {
  "Pending Payment Verification": "warning",
  "Payment Rejected": "cranberry",
  "Payment Confirmed": "forest",
  "Preparing Gift": "champagne",
  "Ready for Delivery": "champagne",
  Delivered: "success",
  Cancelled: "muted",
};

export function FulfillmentBadge({ status }: { status: FulfillmentStatus }) {
  return <Badge tone={fulfillmentTones[status]}>{status}</Badge>;
}
