"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowLeft,
  ClipboardCheck,
  Hourglass,
  Gift,
  Lock,
  ShoppingBag,
  UserRound,
} from "lucide-react";
import type { Grade, Order, PaymentSettings, Product } from "@/lib/types";
import { GRADES, requiresSection } from "@/lib/types";
import { checkoutSchema, type CheckoutFormValues } from "@/lib/validation";
import { useCart } from "@/components/cart/cart-context";
import { Field, Input, Select, Textarea, CheckboxRow } from "@/components/ui/field";
import { Button, ButtonLink } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ProductCardSkeleton } from "@/components/ui/skeleton";
import { PaymentMethodPicker } from "./payment-method";
import { ReceiptUpload, type ReceiptState } from "./receipt-upload";
import { OrderSummary } from "./order-summary";
import { formatETB } from "@/lib/money";
import { saveLastOrder } from "@/lib/placed-order";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Json } from "@/lib/supabase/database.types";
import { usableMethods } from "@/lib/data/mappers";
import { reconcileCart } from "@/lib/cart-reconcile";
import { parseCheckoutError } from "@/lib/checkout-errors";

interface UploadedReceipt {
  /** The File object it was uploaded from (to detect a replaced file). */
  source: File;
  path: string;
  fileName: string;
  fileSize: number;
}

function newIdempotencyKey(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

export function CheckoutClient({
  settings,
  products,
}: {
  settings: PaymentSettings;
  /** Live catalogue, used to refresh cart prices and availability. */
  products: Product[];
}) {
  const router = useRouter();
  const { items, subtotal, clear, hydrated, replaceItems } = useCart();
  const [cartNotice, setCartNotice] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const uploaded = useRef<UploadedReceipt | null>(null);
  const idempotencyKey = useRef<string>("");

  // Refresh the stored cart against the live catalogue (prices can change).
  useEffect(() => {
    if (!hydrated || items.length === 0) return;
    const r = reconcileCart(items, products);
    if (!r.changed) return;
    replaceItems(r.items);
    const parts: string[] = [];
    if (r.removed.length) parts.push(`${r.removed.join(", ")} ${r.removed.length === 1 ? "is" : "are"} no longer available and ${r.removed.length === 1 ? "was" : "were"} removed`);
    if (r.repriced.length) parts.push(`the price of ${r.repriced.join(", ")} has been updated`);
    if (parts.length) setCartNotice(`Heads up: ${parts.join("; ")}. Please review your total.`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, products]);

  useEffect(() => {
    if (!idempotencyKey.current) idempotencyKey.current = newIdempotencyKey();
  }, []);

  const [receipt, setReceipt] = useState<ReceiptState | null>(null);
  const [receiptError, setReceiptError] = useState<string | undefined>();
  const [reviewOpen, setReviewOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    watch,
    setValue,
    trigger,
    getValues,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    mode: "onBlur",
    defaultValues: {
      purchaser: { fullName: "", grade: "" as Grade, section: "", phone: "" },
      giftWrap: false,
      message: "",
    } as Partial<CheckoutFormValues> as CheckoutFormValues,
  });

  // With a single payment method available, preselect it.
  useEffect(() => {
    const m = usableMethods(settings);
    if (m.length === 1) setValue("paymentMethod", m[0].method);
  }, [settings, setValue]);

  const giftWrap = watch("giftWrap");
  const paymentMethod = watch("paymentMethod");
  const purchaserGrade = watch("purchaser.grade");
  const askSection = requiresSection(purchaserGrade);

  // Section is asked only of Grade 9; clear it if the grade changes.
  useEffect(() => {
    if (!askSection) setValue("purchaser.section", "");
  }, [askSection, setValue]);

  const wrapFee =
    giftWrap && settings.wrapEnabled ? settings.wrapFee : 0;
  const total = subtotal + wrapFee;

  const openReview = async () => {
    const formValid = await trigger();
    let receiptValid = true;
    if (!receipt) {
      setReceiptError("Please upload your payment receipt before submitting.");
      receiptValid = false;
    } else {
      setReceiptError(undefined);
    }

    if (formValid && receiptValid) {
      setSubmitError(null);
      setReviewOpen(true);
    } else {
      // Bring the first problem into view.
      const firstInvalid = document.querySelector<HTMLElement>(
        '[data-invalid="true"], [aria-invalid="true"]',
      );
      firstInvalid?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  /** Upload the receipt once; retries reuse the stored object. */
  const ensureReceiptUploaded = async (): Promise<UploadedReceipt> => {
    if (!receipt) throw new Error("receipt_required");
    if (uploaded.current && uploaded.current.source === receipt.file) return uploaded.current;
    const body = new FormData();
    body.append("file", receipt.file, receipt.file.name);
    let res: Response;
    try {
      res = await fetch("/api/receipts", { method: "POST", body });
    } catch {
      throw new Error("upload_failed");
    }
    const json = (await res.json().catch(() => ({}))) as {
      error?: string;
      path?: string;
      fileName?: string;
      fileSize?: number;
    };
    if (!res.ok || !json.path) throw new Error(json.error ?? "upload_failed");
    uploaded.current = {
      source: receipt.file,
      path: json.path,
      fileName: json.fileName ?? "receipt",
      fileSize: json.fileSize ?? receipt.file.size,
    };
    return uploaded.current;
  };

  const placeOrder = async () => {
    setSubmitting(true);
    setSubmitError(null);
    const values = getValues();
    try {
      const rcpt = await ensureReceiptUploaded();
      const section = requiresSection(values.purchaser.grade)
        ? values.purchaser.section?.trim() || undefined
        : undefined;

      const payload = {
        idempotency_key: idempotencyKey.current,
        expectedTotal: total,
        purchaser: {
          fullName: values.purchaser.fullName.trim(),
          grade: values.purchaser.grade,
          section: section ?? null,
          phone: values.purchaser.phone.trim(),
        },
        revealPurchaser: false,
        giftWrap: values.giftWrap && settings.wrapEnabled,
        message: values.message?.trim() || null,
        paymentMethod: values.paymentMethod,
        receipt: { path: rcpt.path, fileName: rcpt.fileName, fileSize: rcpt.fileSize },
        items: items.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
        })),
      };

      const { data, error } = await getSupabaseBrowserClient().rpc("create_order", {
        payload: payload as unknown as Json,
      });
      if (error) throw new Error(error.message);

      const result = data as unknown as {
        id: string;
        reference: string;
        subtotal_minor: number;
        wrap_fee_minor: number;
        total_minor: number;
      };

      // Confirmation summary — server-authoritative reference and totals.
      const order: Order = {
        id: result.id,
        reference: result.reference,
        purchaser: {
          fullName: payload.purchaser.fullName,
          grade: payload.purchaser.grade as Grade,
          phone: payload.purchaser.phone,
          section,
        },
        items: items.map((item) => ({
          productId: item.product.id,
          name: item.product.name,
          unitPrice: item.product.price,
          quantity: item.quantity,
        })),
        customization: {
          giftWrap: payload.giftWrap,
          message: payload.message ?? undefined,
          revealPurchaser: false,
          sameRecipient: true,
        },
        payment: {
          method: values.paymentMethod,
          receiptFileName: rcpt.fileName,
          receiptFileSize: rcpt.fileSize,
        },
        total: result.total_minor,
        wrapFee: result.wrap_fee_minor,
        paymentStatus: "Pending",
        fulfillmentStatus: "Pending Payment Verification",
        submittedAt: new Date().toISOString(),
      };
      saveLastOrder(order);
      idempotencyKey.current = newIdempotencyKey();
      uploaded.current = null;
      clear();
      router.push(`/order/${encodeURIComponent(result.reference)}`);
    } catch (err) {
      const info = parseCheckoutError(err instanceof Error ? err.message : String(err));
      setSubmitting(false);
      if (info.code === "product_unavailable" || info.code === "total_mismatch") {
        // Refresh the catalogue; the reconcile effect updates the cart.
        if (info.productId) {
          replaceItems(items.filter((i) => i.product.id !== info.productId));
        }
        setReviewOpen(false);
        setCartNotice(info.message);
        router.refresh();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      if (info.code === "ordering_closed" || info.code === "payment_method_unavailable") {
        router.refresh();
      }
      if (info.code === "receipt_not_found" || info.code === "receipt_already_used") {
        uploaded.current = null;
      }
      setSubmitError(info.message);
    }
  };

  // --- Loading / empty states -------------------------------------------
  if (!hydrated) {
    return (
      <div className="site-container grid gap-10 py-14 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <ProductCardSkeleton />
        </div>
        <div className="space-y-4">
          <ProductCardSkeleton />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="site-container py-20">
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Add a gift or two before heading to checkout."
          action={<ButtonLink href="/#gifts">Browse gifts</ButtonLink>}
        />
      </div>
    );
  }

  const methods = usableMethods(settings);

  if (!settings.orderingOpen) {
    return (
      <div className="site-container py-20">
        <EmptyState
          icon={Lock}
          title="Ordering is paused"
          description="Secret Santa ordering is temporarily closed. Please check back soon."
          action={<ButtonLink href="/" variant="outline">Back to home</ButtonLink>}
        />
      </div>
    );
  }

  if (methods.length === 0) {
    return (
      <div className="site-container py-20">
        <EmptyState
          icon={Hourglass}
          title="Payment setup in progress"
          description="The club is finishing setting up its Telebirr and CBE payment details. Your cart is saved — please check back shortly to complete your order."
          action={<ButtonLink href="/" variant="outline">Back to home</ButtonLink>}
        />
      </div>
    );
  }

  return (
    <div className="site-container py-10 sm:py-14">
      <div className="mb-8">
        <ButtonLink href="/#gifts" variant="ghost" size="sm" className="-ml-3">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Continue shopping
        </ButtonLink>
        <h1 className="mt-3 font-serif text-3xl font-light text-forest-deep sm:text-4xl">
          Checkout
        </h1>
        <p className="mt-2 text-sm text-charcoal/55">
          No account needed — just a few details and your payment confirmation.
        </p>
        {cartNotice && (
          <div
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-300/70 bg-amber-50 p-4 text-sm text-amber-900"
            role="status"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <p>{cartNotice}</p>
          </div>
        )}
      </div>

      <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr]">
        {/* Form column */}
        <div className="space-y-6">
          {/* Purchaser */}
          <FormCard icon={UserRound} title="Your details" step={1}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Full name"
                htmlFor="p-name"
                required
                error={errors.purchaser?.fullName?.message}
                className="sm:col-span-2"
              >
                <Input
                  id="p-name"
                  placeholder="e.g. Hana Tesfaye"
                  invalid={!!errors.purchaser?.fullName}
                  {...register("purchaser.fullName")}
                />
              </Field>
              <Field
                label="Grade"
                htmlFor="p-grade"
                required
                error={errors.purchaser?.grade?.message}
              >
                <Select
                  id="p-grade"
                  invalid={!!errors.purchaser?.grade}
                  defaultValue=""
                  {...register("purchaser.grade")}
                >
                  <option value="" disabled>
                    Select grade
                  </option>
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </Select>
              </Field>
              {askSection && (
                <Field
                  label="Section"
                  htmlFor="p-section"
                  required
                  error={errors.purchaser?.section?.message}
                >
                  <Input
                    id="p-section"
                    placeholder="e.g. 9B"
                    autoComplete="off"
                    maxLength={40}
                    invalid={!!errors.purchaser?.section}
                    {...register("purchaser.section")}
                  />
                </Field>
              )}
              <Field
                label="Phone number"
                htmlFor="p-phone"
                required
                hint="Telebirr/CBE updates may use this number."
                className={askSection ? "sm:col-span-2" : undefined}
                error={errors.purchaser?.phone?.message}
              >
                <Input
                  id="p-phone"
                  type="tel"
                  inputMode="tel"
                  placeholder="09xxxxxxxx"
                  invalid={!!errors.purchaser?.phone}
                  {...register("purchaser.phone")}
                />
              </Field>
            </div>
          </FormCard>

          {/* Gift options */}
          <FormCard icon={Gift} title="Gift options" step={2}>
            <div className="space-y-3">
              <CheckboxRow
                label="Add gift wrapping"
                description={
                  settings.wrapEnabled
                    ? settings.wrapFee > 0
                      ? `Wrapping fee: ${formatETB(settings.wrapFee)}`
                      : "Complimentary — wrapped with care."
                    : "Gift wrapping is currently unavailable."
                }
                checked={giftWrap}
                onChange={(v) => setValue("giftWrap", v)}
              />
              <Field
                label="Personalized message (optional)"
                htmlFor="message"
                error={errors.message?.message}
              >
                <Textarea
                  id="message"
                  placeholder="Write a short Christmas note for the recipient…"
                  invalid={!!errors.message}
                  {...register("message")}
                />
              </Field>
              <p className="text-xs text-charcoal/50">
                Every gift is anonymous — your name is never shared with the recipient.
              </p>
            </div>
          </FormCard>

          {/* Payment */}
          <FormCard icon={ClipboardCheck} title="Payment" step={3}>
            <p className="mb-4 text-sm text-charcoal/60">
              Transfer the exact total using{" "}
              {methods.map((m) => m.method).join(" or ")}, then upload your receipt
              below. Your order is confirmed once the club verifies payment.
            </p>

            <div data-invalid={errors.paymentMethod ? "true" : undefined}>
              <PaymentMethodPicker
                settings={settings}
                total={total}
                value={paymentMethod ?? null}
                onChange={(m) => setValue("paymentMethod", m, { shouldValidate: true })}
              />
              {errors.paymentMethod && (
                <p className="mt-2 text-xs font-medium text-cranberry" role="alert">
                  {errors.paymentMethod.message}
                </p>
              )}
            </div>

            <div className="mt-5 grid gap-4">
              <Field label="Payment receipt" required>
                <ReceiptUpload
                  value={receipt}
                  onChange={(r) => {
                    setReceipt(r);
                    if (r) setReceiptError(undefined);
                  }}
                  error={receiptError}
                />
              </Field>
            </div>
          </FormCard>

          <div className="lg:hidden">
            <SummaryPanel
              items={items}
              subtotal={subtotal}
              wrapFee={wrapFee}
              total={total}
            />
          </div>

          <Button size="lg" fullWidth onClick={openReview}>
            Review order · {formatETB(total)}
          </Button>
        </div>

        {/* Summary sidebar (desktop) */}
        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <SummaryPanel
              items={items}
              subtotal={subtotal}
              wrapFee={wrapFee}
              total={total}
            />
          </div>
        </aside>
      </div>

      {/* Review dialog */}
      <ReviewDialog
        open={reviewOpen}
        onClose={() => !submitting && setReviewOpen(false)}
        onConfirm={() => void placeOrder()}
        submitting={submitting}
        error={submitError}
        order={reviewOpen ? buildOrderPreview(getValues, items, total, wrapFee) : null}
      />
    </div>
  );
}

// --- Sub-components ------------------------------------------------------

function FormCard({
  icon: Icon,
  title,
  step,
  children,
}: {
  icon: typeof UserRound;
  title: string;
  step: number;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-charcoal/10 bg-white/50 p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-forest/8 text-forest">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <h2 className="font-serif text-xl font-light text-forest-deep">
          {title}
        </h2>
        <span className="ml-auto text-xs text-charcoal/40">Step {step} of 3</span>
      </div>
      {children}
    </section>
  );
}

function SummaryPanel({
  items,
  subtotal,
  wrapFee,
  total,
}: {
  items: ReturnType<typeof useCart>["items"];
  subtotal: number;
  wrapFee: number;
  total: number;
}) {
  return (
    <div className="rounded-2xl border border-charcoal/10 bg-white/50 p-5 sm:p-6">
      <h2 className="mb-4 font-serif text-xl font-light text-forest-deep">
        Order summary
      </h2>
      <OrderSummary
        items={items}
        subtotal={subtotal}
        wrapFee={wrapFee}
        total={total}
      />
    </div>
  );
}

// Helper to assemble a lightweight order preview for the review dialog.
function buildOrderPreview(
  getValues: () => CheckoutFormValues,
  items: ReturnType<typeof useCart>["items"],
  total: number,
  wrapFee: number,
) {
  return { values: getValues(), items, total, wrapFee };
}

type OrderPreview = ReturnType<typeof buildOrderPreview>;

function ReviewDialog({
  open,
  onClose,
  onConfirm,
  submitting,
  order,
  error,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  submitting: boolean;
  order: OrderPreview | null;
  error: string | null;
}) {
  if (!order) return null;
  const { values, items, total, wrapFee } = order;
  const section = requiresSection(values.purchaser.grade)
    ? values.purchaser.section?.trim()
    : undefined;

  return (
    <Dialog open={open} onClose={onClose} label="Review your order" size="lg">
      <div className="p-6 sm:p-8">
        <h2 className="font-serif text-2xl font-light text-forest-deep">
          Review your order
        </h2>
        <p className="mt-1 text-sm text-charcoal/55">
          Please confirm everything looks right before placing your order.
        </p>

        <div className="mt-6 space-y-5 text-sm">
          <ReviewBlock title="Gifts">
            <ul className="space-y-1.5">
              {items.map((item) => (
                <li key={item.product.id} className="flex justify-between gap-4">
                  <span className="text-charcoal/80">
                    {item.product.name} × {item.quantity}
                  </span>
                  <span className="shrink-0 tabular-nums text-charcoal">
                    {formatETB(item.product.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>
          </ReviewBlock>

          <ReviewBlock title="Purchaser">
            {values.purchaser.fullName} · {values.purchaser.grade}
            {section ? ` · Section ${section}` : ""} · {values.purchaser.phone}
          </ReviewBlock>

          <ReviewBlock title="Gift options">
            {values.giftWrap ? "Gift wrapped" : "No wrapping"}
            {values.message ? " · Message included" : ""} · Anonymous
          </ReviewBlock>

          <ReviewBlock title="Payment">
            {values.paymentMethod} · receipt attached
          </ReviewBlock>

          <div className="flex items-baseline justify-between border-t hairline pt-4">
            <span className="font-serif text-lg font-light text-forest-deep">
              Total {wrapFee > 0 ? "(incl. wrapping)" : ""}
            </span>
            <span className="font-serif text-xl font-medium tabular-nums text-forest-deep">
              {formatETB(total)}
            </span>
          </div>
        </div>

        {error && (
          <div
            className="mt-6 flex items-start gap-2.5 rounded-lg border border-cranberry/25 bg-cranberry/5 p-3 text-sm text-cranberry"
            role="alert"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <p>{error}</p>
          </div>
        )}

        <div className="mt-7 flex flex-col gap-3 sm:flex-row-reverse">
          <Button
            fullWidth
            size="lg"
            loading={submitting}
            onClick={onConfirm}
          >
            {submitting ? "Placing order…" : error ? "Try again" : "Place Order"}
          </Button>
          <Button fullWidth size="lg" variant="ghost" onClick={onClose} disabled={submitting}>
            Back to edit
          </Button>
        </div>
        <p className="mt-4 text-center text-xs text-charcoal/45">
          Placing your order submits it for payment verification. This website
          never charges you — you pay only through your own Telebirr or CBE transfer.
        </p>
      </div>
    </Dialog>
  );
}

function ReviewBlock({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="eyebrow mb-1.5">{title}</p>
      <div className="text-charcoal/80">{children}</div>
    </div>
  );
}
