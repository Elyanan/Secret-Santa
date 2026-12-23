/**
 * Domain models for Secret Santa — Yeneta Academy.
 *
 * These types are the single source of truth for the whole frontend. The
 * Supabase data layer (lib/data) maps database rows into these exact shapes,
 * so UI components are independent of the storage schema.
 *
 * Monetary values are always stored as integer minor units (ETB santim,
 * 1 ETB = 100 santim) to avoid floating-point rounding errors. Use the
 * helpers in lib/money.ts to format and compute.
 */

export type Grade = "Grade 9" | "Grade 10" | "Grade 11" | "Grade 12";

export const GRADES: Grade[] = ["Grade 9", "Grade 10", "Grade 11", "Grade 12"];

export type ProductCategory =
  | "Watches"
  | "Perfumes"
  | "Bracelets"
  | "Necklaces"
  | "Accessories"
  | "Chocolates"
  | "Stationery"
  | "Keychains"
  | "Gift Sets";

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  "Watches",
  "Perfumes",
  "Bracelets",
  "Necklaces",
  "Accessories",
  "Chocolates",
  "Stationery",
  "Keychains",
  "Gift Sets",
];

export interface ProductImage {
  /** product_images row id (admin only). */
  id?: string;
  /** Object path inside the public "product-images" bucket. */
  path: string;
  /** Public CDN URL for display. */
  url: string;
  alt?: string;
  isPrimary: boolean;
}

export interface Product {
  id: string;
  name: string;
  /** URL slug (unique). */
  slug?: string;
  /** Price in integer minor units (santim). 100 = 1.00 ETB. */
  price: number;
  description: string;
  category: ProductCategory;
  /**
   * Primary photograph URL. When absent, the UI renders an elegant
   * category-based placeholder.
   */
  image?: string;
  /** All photographs, primary first. */
  images?: ProductImage[];
  /** Administrator flag — unavailable products are hidden from the shop. */
  available: boolean;
  /** Only published products appear on the storefront. */
  published: boolean;
  /**
   * Optional internal cost (minor units) used for profit calculations.
   * Present ONLY in administrator data — never returned to the public.
   */
  cost?: number;
  displayOrder?: number;
  /** Set when the product has been archived (admin only). */
  archivedAt?: string;
  /** Seeded demonstration record (removable before launch). */
  isDemo?: boolean;
  createdAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Purchaser {
  fullName: string;
  grade: Grade;
  phone: string;
  /** Asked only of Grade 9 purchasers (required for them). */
  section?: string;
}

/** Grades whose purchasers must give their section at checkout. */
export const SECTION_REQUIRED_GRADES: Grade[] = ["Grade 9"];

export function requiresSection(grade: string | undefined): boolean {
  return SECTION_REQUIRED_GRADES.includes(grade as Grade);
}

export interface Recipient {
  fullName: string;
  grade: Grade;
  /** e.g. section / homeroom, used to physically locate the recipient. */
  section?: string;
}

export interface GiftCustomization {
  giftWrap: boolean;
  message?: string;
  /** Whether the gift message reveals the purchaser's identity. */
  revealPurchaser: boolean;
  /** Are all items for one recipient, or different recipients per item? */
  sameRecipient: boolean;
}

export type PaymentMethod = "Telebirr" | "CBE";

export interface PaymentDetails {
  method: PaymentMethod;
  /** No longer asked at checkout; present on older orders only. */
  transactionReference?: string;
  /** Object path in the PRIVATE "receipts" bucket (admin access only). */
  receiptPath?: string;
  receiptFileName?: string;
  receiptFileSize?: number;
}

export type FulfillmentStatus =
  | "Pending Payment Verification"
  | "Payment Rejected"
  | "Payment Confirmed"
  | "Preparing Gift"
  | "Ready for Delivery"
  | "Delivered"
  | "Cancelled";

export const FULFILLMENT_STATUSES: FulfillmentStatus[] = [
  "Pending Payment Verification",
  "Payment Rejected",
  "Payment Confirmed",
  "Preparing Gift",
  "Ready for Delivery",
  "Delivered",
  "Cancelled",
];

export type PaymentStatus = "Pending" | "Confirmed" | "Rejected";

export interface OrderItem {
  productId: string;
  name: string;
  /** Unit price captured at order time (minor units). */
  unitPrice: number;
  quantity: number;
  /** For the confirmation page's pictures only; not stored with the order. */
  slug?: string;
  image?: string;
  /** Per-item recipient when the order uses different recipients. */
  recipient?: Recipient;
}

export interface Order {
  id: string;
  reference: string;
  purchaser: Purchaser;
  /**
   * Recipient — no longer collected (the recipient stays anonymous). Present
   * only on orders placed before checkout was simplified.
   */
  recipient?: Recipient;
  items: OrderItem[];
  customization: GiftCustomization;
  payment: PaymentDetails;
  /** Order total in minor units (items + optional wrapping fee). */
  total: number;
  wrapFee: number;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  rejectionReason?: string;
  /** Seeded demonstration record (removable before launch). */
  isDemo?: boolean;
  submittedAt: string;
}

export interface OrderStatusEvent {
  kind: "payment" | "fulfillment";
  fromStatus?: string;
  toStatus: string;
  note?: string;
  changedAt: string;
}

export interface PaymentAccount {
  method: PaymentMethod;
  accountHolder: string;
  accountNumber: string;
  instructions: string;
  /** Shown to customers and accepted at checkout. */
  enabled: boolean;
  /**
   * The administrator has confirmed these are the real account details.
   * Orders are refused for a method until this is true.
   */
  configured: boolean;
}

export interface PaymentSettings {
  telebirr: PaymentAccount;
  cbe: PaymentAccount;
  /** Gift wrapping fee in minor units. 0 = free wrapping. */
  wrapFee: number;
  wrapEnabled: boolean;
  /** Global switch — when false, ordering is paused. */
  orderingOpen: boolean;
  siteNote: string;
}

export interface AdminAccount {
  id: string;
  email: string;
  displayName: string;
}

export interface DashboardStats {
  totalOrders: number;
  pendingVerification: number;
  confirmedPayments: number;
  preparing: number;
  readyForDelivery: number;
  delivered: number;
  /** Confirmed sales in minor units. */
  confirmedSales: number;
}
