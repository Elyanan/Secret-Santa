/**
 * Row → domain mappers.
 *
 * Supabase rows (snake_case, integer minor units) are converted into the
 * exact domain shapes in lib/types.ts so UI components never change. Pure
 * functions — safe on both the server and the client.
 */
import type { Database } from "@/lib/supabase/database.types";
import type {
  FulfillmentStatus,
  Grade,
  Order,
  OrderItem,
  OrderStatusEvent,
  PaymentAccount,
  PaymentMethod,
  PaymentSettings,
  PaymentStatus,
  Product,
  ProductCategory,
  ProductImage,
  Recipient,
} from "@/lib/types";
import { productImageUrl } from "@/lib/supabase/storage";

type T = Database["public"]["Tables"];
export type ProductRow = T["products"]["Row"];
export type ProductImageRow = T["product_images"]["Row"];
export type OrderRow = T["orders"]["Row"];
export type OrderItemRow = T["order_items"]["Row"];
export type OrderRecipientRow = T["order_recipients"]["Row"];
export type StoreSettingsRow = T["store_settings"]["Row"];
export type PaymentMethodRow = T["payment_methods"]["Row"];
export type CategoryRow = T["categories"]["Row"];

// --- Products --------------------------------------------------------------

/** Shape returned by the storefront_products / get_storefront_product RPCs. */
export interface StorefrontProductJson {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  price_minor: number;
  available: boolean;
  created_at: string;
  images?: { path: string; alt: string | null; is_primary: boolean }[];
}

/** Public product — never carries internal cost. */
export function mapStorefrontProduct(p: StorefrontProductJson): Product {
  const images: ProductImage[] = (p.images ?? []).map((i) => ({
    path: i.path,
    url: productImageUrl(i.path) ?? "",
    alt: i.alt ?? undefined,
    isPrimary: !!i.is_primary,
  }));
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    price: p.price_minor,
    description: p.description,
    category: p.category as ProductCategory,
    image: images[0]?.url,
    images,
    available: p.available,
    published: true,
    createdAt: p.created_at,
  };
}

export type AdminProductRow = ProductRow & {
  categories: { name: string } | null;
  product_images: ProductImageRow[] | null;
};

function sortImages(rows: ProductImageRow[]): ProductImageRow[] {
  return [...rows].sort((a, b) => {
    if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
    return a.display_order - b.display_order;
  });
}

/** Administrator product — includes cost and image row ids. */
export function mapAdminProduct(r: AdminProductRow): Product {
  const images: ProductImage[] = sortImages(r.product_images ?? []).map((i) => ({
    id: i.id,
    path: i.storage_path,
    url: productImageUrl(i.storage_path) ?? "",
    alt: i.alt ?? undefined,
    isPrimary: i.is_primary,
  }));
  return {
    id: r.id,
    name: r.name,
    slug: r.slug,
    price: r.price_minor,
    description: r.description,
    category: (r.categories?.name ?? "Accessories") as ProductCategory,
    image: images[0]?.url,
    images,
    available: r.available,
    published: r.published,
    cost: r.cost_minor ?? undefined,
    displayOrder: r.display_order,
    archivedAt: r.archived_at ?? undefined,
    isDemo: r.is_demo,
    createdAt: r.created_at,
  };
}

// --- Orders ----------------------------------------------------------------

export type OrderRowFull = OrderRow & {
  order_items: OrderItemRow[] | null;
  order_recipients: OrderRecipientRow[] | null;
};

function mapRecipient(r: OrderRecipientRow): Recipient {
  return {
    fullName: r.full_name,
    grade: r.grade as Grade,
    section: r.section ?? undefined,
  };
}

export function mapOrder(r: OrderRowFull): Order {
  const recipients = r.order_recipients ?? [];
  const primaryRow = recipients.find((x) => x.order_item_id === null);
  const items: OrderItem[] = [...(r.order_items ?? [])]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((it) => {
      const own = recipients.find((x) => x.order_item_id === it.id);
      return {
        productId: it.product_id ?? "",
        name: it.product_name,
        unitPrice: it.unit_price_minor,
        quantity: it.quantity,
        recipient: !r.same_recipient && own ? mapRecipient(own) : undefined,
      };
    });

  return {
    id: r.id,
    reference: r.reference,
    purchaser: {
      fullName: r.purchaser_name,
      grade: r.purchaser_grade as Grade,
      phone: r.purchaser_phone,
      section: r.purchaser_section ?? undefined,
    },
    recipient: primaryRow ? mapRecipient(primaryRow) : undefined,
    items,
    customization: {
      giftWrap: r.gift_wrap,
      message: r.message ?? undefined,
      revealPurchaser: r.reveal_purchaser,
      sameRecipient: r.same_recipient,
    },
    payment: {
      method: r.payment_method as PaymentMethod,
      transactionReference: r.transaction_reference ?? undefined,
      receiptPath: r.receipt_path ?? undefined,
      receiptFileName: r.receipt_file_name ?? undefined,
      receiptFileSize: r.receipt_file_size ?? undefined,
    },
    total: r.total_minor,
    wrapFee: r.wrap_fee_minor,
    paymentStatus: r.payment_status as PaymentStatus,
    fulfillmentStatus: r.fulfillment_status as FulfillmentStatus,
    rejectionReason: r.rejection_reason ?? undefined,
    isDemo: r.is_demo,
    submittedAt: r.submitted_at,
  };
}

export function mapStatusEvent(r: T["order_status_history"]["Row"]): OrderStatusEvent {
  return {
    kind: r.kind as "payment" | "fulfillment",
    fromStatus: r.from_status ?? undefined,
    toStatus: r.to_status,
    note: r.note ?? undefined,
    changedAt: r.changed_at,
  };
}

// --- Settings --------------------------------------------------------------

const EMPTY_ACCOUNT = (method: PaymentMethod): PaymentAccount => ({
  method,
  accountHolder: "",
  accountNumber: "",
  instructions: "",
  enabled: false,
  configured: false,
});

function mapAccount(method: PaymentMethod, rows: PaymentMethodRow[]): PaymentAccount {
  const row = rows.find((r) => r.method === method);
  if (!row) return EMPTY_ACCOUNT(method);
  return {
    method,
    accountHolder: row.account_holder,
    accountNumber: row.account_number,
    instructions: row.instructions,
    enabled: row.enabled,
    configured: row.configured,
  };
}

export function mapSettings(
  store: StoreSettingsRow | null,
  methods: PaymentMethodRow[],
): PaymentSettings {
  return {
    telebirr: mapAccount("Telebirr", methods),
    cbe: mapAccount("CBE", methods),
    wrapFee: store?.wrap_fee_minor ?? 0,
    wrapEnabled: store?.wrap_enabled ?? false,
    orderingOpen: store?.ordering_open ?? false,
    siteNote: store?.site_note ?? "",
  };
}

/** Payment methods a customer may actually pay with right now. */
export function usableMethods(settings: PaymentSettings): PaymentAccount[] {
  return [settings.telebirr, settings.cbe].filter((a) => a.enabled && a.configured);
}
