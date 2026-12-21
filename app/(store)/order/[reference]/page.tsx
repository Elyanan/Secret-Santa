import type { Metadata } from "next";
import { OrderConfirmation } from "@/components/checkout/order-confirmation";

export const metadata: Metadata = {
  title: "Order confirmed — Secret Santa",
};

export default function OrderPage({
  params,
}: {
  params: { reference: string };
}) {
  return <OrderConfirmation reference={decodeURIComponent(params.reference)} />;
}
