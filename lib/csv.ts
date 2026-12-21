/**
 * CSV export for the administrator's order list.
 *
 * Cells are quoted per RFC 4180, and any value that a spreadsheet would treat
 * as a formula (=, +, -, @, tab, CR) is prefixed with an apostrophe to prevent
 * CSV/formula injection from student-entered text.
 */
import type { Order } from "@/lib/types";
import { toMajor } from "@/lib/money";

export function csvCell(value: unknown): string {
  let s = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (/[",\n\r]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCsv(rows: unknown[][]): string {
  return rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
}

export const ORDER_CSV_HEADERS = [
  "Reference",
  "Submitted",
  "Purchaser",
  "Purchaser grade",
  "Purchaser section",
  "Purchaser phone",
  "Items",
  "Gift wrap",
  "Message",
  "Payment method",
  "Total (ETB)",
  "Payment status",
  "Fulfillment status",
];

export function ordersToCsv(orders: Order[]): string {
  const rows: unknown[][] = [ORDER_CSV_HEADERS];
  for (const o of orders) {
    const items = o.items.map((i) => `${i.name} ×${i.quantity}`).join("; ");
    rows.push([
      o.reference,
      o.submittedAt,
      o.purchaser.fullName,
      o.purchaser.grade,
      o.purchaser.section ?? "",
      o.purchaser.phone,
      items,
      o.customization.giftWrap ? "Yes" : "No",
      o.customization.message ?? "",
      o.payment.method,
      toMajor(o.total).toFixed(2),
      o.paymentStatus,
      o.fulfillmentStatus,
    ]);
  }
  // BOM so Excel opens UTF-8 (Amharic names) correctly.
  return "\uFEFF" + toCsv(rows);
}
