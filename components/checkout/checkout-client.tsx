"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowLeft, Hourglass, Lock, ShoppingBag } from "lucide-react";
import type { CartItem, Grade, Order, PaymentSettings, Product } from "@/lib/types";
import { GRADES, requiresSection } from "@/lib/types";
import { checkoutSchema, type CheckoutFormValues } from "@/lib/validation";
import { useCart } from "@/components/cart/cart-context";
import { GiftWrapOption } from "@/components/cart/gift-wrap-option";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Button, ButtonLink } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { StarLoader } from "@/components/festive/decor";
import { PaymentMethodPicker } from "./payment-method";
import { ReceiptUpload, type ReceiptState } from "./receipt-upload";
import { OrderSummary } from "./order-summary";
import { formatETB } from "@/lib/money";
import { getAttempt, saveAttempt, saveLastOrder, type CheckoutAttempt } from "@/lib/placed-order";
import type { Json } from "@/lib/supabase/database.types";
import { usableMethods } from "@/lib/data/mappers";
import { isKnownCheckoutError, parseCheckoutError } from "@/lib/checkout-errors";

interface UploadedReceipt {
  /** The File object it was uploaded from (to detect a replaced file). */
  source: File;
  path: string;
  fileName: string;
  fileSize: number;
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
  const { items, subtotal, clear, hydrated, removeItem, syncWithShop, giftWrap, setGiftWrap } = useCart();
  const [cartNotice, setCartNotice] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ReceiptState | null>(null);
  const [receiptError, setReceiptError] = useState<string | undefined>();
  const [reviewOpen, setReviewOpen] = useState(false);
  const [phase, setPhase] = useState<"editing" | "submitting" | "done">("editing");
  const uploaded = useRef<UploadedReceipt | null>(null);
  const attempt = useRef<CheckoutAttempt | null>(null);
  const busy = useRef(false);

  // Refresh the stored cart against the live catalogue (prices can change).
  useEffect(() => {
    if (!hydrated) return;
    const message = syncWithShop(products);
    if (message) setCartNotice(message);
  }, [hydrated, products, syncWithShop]);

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
      message: "",
    } as Partial<CheckoutFormValues> as CheckoutFormValues,
  });

  // With a single payment method available, preselect it.
  useEffect(() => {
    const m = usableMethods(settings);
    if (m.length === 1) setValue("paymentMethod", m[0].method);
  }, [settings, setValue]);

  const paymentMethod = watch("paymentMethod");
  const askSection = requiresSection(watch("purchaser.grade"));
  const messageLength = (watch("message") ?? "").length;

  // Section is asked only of Grade 9; clear it if the grade changes.
  useEffect(() => {
    if (!askSection) setValue("purchaser.section", "");
  }, [askSection, setValue]);

  const wrapped = giftWrap && settings.wrapEnabled;
  const wrapFee = wrapped ? settings.wrapFee : 0;
  const total = subtotal + wrapFee;

  const openReview = async () => {
    const formValid = await trigger();
    setReceiptError(receipt ? undefined : "Please upload your payment receipt first.");
    if (formValid && receipt) {
      setSubmitError(null);
      setReviewOpen(true);
      return;
    }
    // Bring the first problem into view once the messages have rendered.
    window.setTimeout(() => {
      const first = document.querySelector<HTMLElement>('[data-invalid="true"], [aria-invalid="true"]');
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      const focusable = first?.matches("input, select, textarea") ? first : first?.querySelector<HTMLElement>("button, input");
      focusable?.focus({ preventScroll: true });
    }, 50);
  };

  /** Upload the receipt once; retries reuse the stored object. */
  const ensureReceiptUploaded = async (): Promise<UploadedReceipt> => {
    if (!receipt) throw new Error("receipt_required");
    if (uploaded.current?.source === receipt.file) return uploaded.current;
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
    if (!res.ok || !json.path) {
      throw new Error(json.error ?? (res.status === 413 ? "upload_too_large" : "upload_failed"));
    }
    uploaded.current = {
      source: receipt.file,
      path: json.path,
      fileName: json.fileName ?? "receipt",
      fileSize: json.fileSize ?? receipt.file.size,
    };
    return uploaded.current;
  };

  const placeOrder = async () => {
    if (busy.current) return; // a second tap before React re-renders
    busy.current = true;
    setPhase("submitting");
    setSubmitError(null);
    const values = getValues();
    attempt.current ??= getAttempt();
    try {
      const rcpt = await ensureReceiptUploaded();
      const section = requiresSection(values.purchaser.grade)
        ? values.purchaser.section?.trim() || undefined
        : undefined;
      const message = values.message?.trim() || undefined;

      const snapshot: Order = {
        id: "",
        reference: "",
        purchaser: {
          fullName: values.purchaser.fullName.trim(),
          grade: values.purchaser.grade as Grade,
          phone: values.purchaser.phone.trim(),
          section,
        },
        items: items.map(({ product, quantity }) => ({
          productId: product.id,
          name: product.name,
          unitPrice: product.price,
          quantity,
          slug: product.slug,
          image: product.image,
        })),
        customization: { giftWrap: wrapped, message, revealPurchaser: false, sameRecipient: true },
        payment: {
          method: values.paymentMethod,
          receiptFileName: rcpt.fileName,
          receiptFileSize: rcpt.fileSize,
        },
        total,
        wrapFee,
        paymentStatus: "Pending",
        fulfillmentStatus: "Pending Payment Verification",
        submittedAt: new Date().toISOString(),
      };
      const earlier = attempt.current.unconfirmed;
      attempt.current = { key: attempt.current.key, unconfirmed: earlier ?? snapshot };
      saveAttempt(attempt.current);

      const payload = {
        idempotency_key: attempt.current.key,
        expectedTotal: total,
        purchaser: { ...snapshot.purchaser, section: section ?? null },
        revealPurchaser: false,
        giftWrap: wrapped,
        message: message ?? null,
        paymentMethod: values.paymentMethod,
        receipt: { path: rcpt.path, fileName: rcpt.fileName, fileSize: rcpt.fileSize },
        items: snapshot.items.map(({ productId, quantity }) => ({ productId, quantity })),
      };

      // Loaded only now: shoppers who are still browsing never download it.
      const { getSupabaseBrowserClient } = await import("@/lib/supabase/client");
      const { data, error } = await getSupabaseBrowserClient().rpc("create_order", {
        payload: payload as unknown as Json,
      });
      if (error) throw new Error(error.message);

      const result = data as unknown as {
        id: string;
        reference: string;
        wrap_fee_minor: number;
        total_minor: number;
        idempotent: boolean;
      };
      if (!result?.reference) throw new Error("unknown");

      // If an earlier try had already been saved, show that order.
      saveLastOrder({
        ...(result.idempotent && earlier ? earlier : snapshot),
        id: result.id,
        reference: result.reference,
        total: result.total_minor,
        wrapFee: result.wrap_fee_minor,
      });
      saveAttempt(null);
      setPhase("done");
      router.push(`/order/${encodeURIComponent(result.reference)}`);
      clear();
    } catch (err) {
      const info = parseCheckoutError(err instanceof Error ? err.message : String(err));
      busy.current = false;
      setPhase("editing");
      if (isKnownCheckoutError(info.code) && attempt.current && !info.code.startsWith("upload_")) {
        // The server refused this order, so nothing is waiting to be found.
        attempt.current = { key: attempt.current.key };
        saveAttempt(attempt.current);
      }
      if (info.code === "gift_wrap_unavailable") setGiftWrap(false);
      if (["product_unavailable", "total_mismatch", "gift_wrap_unavailable"].includes(info.code)) {
        if (info.productId) removeItem(info.productId);
        setReviewOpen(false);
        setCartNotice(info.message);
        router.refresh(); // new prices arrive through the effect above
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
      <div className="site-container py-8 sm:py-12">
        <CheckoutHeading />
        <div role="status" className="flex min-h-[50vh] items-center justify-center">
          <StarLoader className="h-12 w-12 text-champagne" />
          <span className="sr-only">Loading your cart</span>
        </div>
      </div>
    );
  }
  if (phase === "done") {
    return (
      <div role="status" className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <StarLoader className="h-12 w-12 text-champagne" />
        <p className="font-serif text-2xl text-cranberry">
          Your order is in. One moment
        </p>
      </div>
    );
  }

  const methods = usableMethods(settings);
  const blocked =
    items.length === 0
      ? {
          icon: ShoppingBag,
          title: "Your cart is empty",
          description: cartNotice ?? "Add a gift or two before heading to checkout.",
          action: <ButtonLink href="/#gifts" variant="festive">Browse the gifts</ButtonLink>,
        }
      : !settings.orderingOpen
        ? {
            icon: Lock,
            title: "Ordering is paused",
            description: "Secret Santa ordering is closed for the moment. Your cart is saved, so please check back soon.",
            action: <ButtonLink href="/" variant="outline">Back to the shop</ButtonLink>,
          }
        : methods.length === 0
          ? {
              icon: Hourglass,
              title: "Payment setup in progress",
              description: "The club is still setting up its payment details. Your cart is saved, so please check back shortly.",
              action: <ButtonLink href="/" variant="outline">Back to the shop</ButtonLink>,
            }
          : null;
  if (blocked) {
    return (
      <div className="site-container py-16 sm:py-24">
        <EmptyState {...blocked} />
      </div>
    );
  }

  const summary = <SummaryPanel items={items} subtotal={subtotal} wrapFee={wrapFee} wrapped={wrapped} total={total} />;

  return (
    <div className="site-container py-8 sm:py-12">
      <CheckoutHeading />
      {cartNotice && (
        <p role="status" className="mt-5 flex items-start gap-3 rounded-2xl border border-champagne bg-champagne/20 p-4">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-champagne-dark" aria-hidden />
          {cartNotice}
        </p>
      )}

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1.6fr_1fr]">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void openReview();
          }}
          className="min-w-0 space-y-6"
        >
          <FormCard title="Your details" step={1}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" htmlFor="p-name" required error={errors.purchaser?.fullName?.message} className="sm:col-span-2">
                <Input id="p-name" autoComplete="name" placeholder="e.g. Hana Tesfaye" invalid={!!errors.purchaser?.fullName} {...register("purchaser.fullName")} />
              </Field>
              <Field label="Grade" htmlFor="p-grade" required error={errors.purchaser?.grade?.message}>
                <Select id="p-grade" invalid={!!errors.purchaser?.grade} defaultValue="" {...register("purchaser.grade")}>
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
                <Field label="Section" htmlFor="p-section" required error={errors.purchaser?.section?.message}>
                  <Input id="p-section" placeholder="e.g. 9B" autoComplete="off" maxLength={40} invalid={!!errors.purchaser?.section} {...register("purchaser.section")} />
                </Field>
              )}
              <Field
                label="Phone number"
                htmlFor="p-phone"
                required
                hint="The club calls this number only if something needs checking."
                className={askSection ? "sm:col-span-2" : undefined}
                error={errors.purchaser?.phone?.message}
              >
                <Input id="p-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="09xxxxxxxx" invalid={!!errors.purchaser?.phone} {...register("purchaser.phone")} />
              </Field>
            </div>
          </FormCard>

          <FormCard title="Make it special" step={2}>
            <div className="space-y-5">
              {settings.wrapEnabled && <GiftWrapOption fee={settings.wrapFee} checked={giftWrap} onChange={setGiftWrap} />}
              <Field
                label="Christmas message (optional)"
                htmlFor="message"
                hint={`Delivered with the gift. Your name is never shared. ${messageLength}/280`}
                error={errors.message?.message}
              >
                <Textarea id="message" maxLength={280} placeholder="Write a short Christmas note for them" invalid={!!errors.message} {...register("message")} />
              </Field>
            </div>
          </FormCard>

          <FormCard title="Pay and upload your receipt" step={3}>
            <p className="mb-4 text-charcoal/80">
              Send the exact total to {methods.length > 1 ? "either account below, and choose the one you used" : "the account below"}.
            </p>
            <div data-invalid={errors.paymentMethod ? "true" : undefined}>
              <PaymentMethodPicker
                settings={settings}
                total={total}
                value={paymentMethod ?? null}
                onChange={(m) => setValue("paymentMethod", m, { shouldValidate: true })}
              />
              {errors.paymentMethod && (
                <p className="mt-2 text-sm font-medium text-cranberry" role="alert">
                  {errors.paymentMethod.message}
                </p>
              )}
            </div>
            <div className="mt-6">
              <p className="font-semibold">Payment receipt</p>
              <p className="mb-3 text-sm text-charcoal/75">
                Make sure the amount, date and transaction number can be read. Only the club’s administrators see it.
              </p>
              <ReceiptUpload
                value={receipt}
                onChange={(r) => {
                  setReceipt(r);
                  if (r) setReceiptError(undefined);
                }}
                error={receiptError}
              />
            </div>
          </FormCard>

          <div className="lg:hidden">{summary}</div>

          <Button type="submit" size="lg" fullWidth variant="festive">
            Review order, {formatETB(total)}
          </Button>
        </form>

        <aside className="hidden lg:sticky lg:top-28 lg:block">{summary}</aside>
      </div>

      <ReviewDialog
        open={reviewOpen}
        onClose={() => phase !== "submitting" && setReviewOpen(false)}
        onConfirm={() => void placeOrder()}
        submitting={phase === "submitting"}
        error={submitError}
        values={getValues()}
        items={items}
        wrapped={wrapped}
        wrapFee={wrapFee}
        total={total}
      />
    </div>
  );
}

// --- Sub-components ------------------------------------------------------

function FormCard({ title, step, children }: { title: string; step: number; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="card p-4 sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest font-serif text-xl text-champagne-light">
          {step}
        </span>
        <h2 className="font-serif text-2xl leading-tight text-forest-deep">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function SummaryPanel(props: React.ComponentProps<typeof OrderSummary>) {
  return (
    <section aria-label="Order summary" className="card overflow-hidden">
      <div aria-hidden className="candy-stripe h-2" />
      <div className="p-4 sm:p-6">
        <h2 className="mb-2 font-serif text-2xl text-forest-deep">Order summary</h2>
        <OrderSummary {...props} />
      </div>
    </section>
  );
}

function ReviewDialog({
  open,
  onClose,
  onConfirm,
  submitting,
  error,
  values,
  items,
  wrapped,
  wrapFee,
  total,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  submitting: boolean;
  error: string | null;
  values: CheckoutFormValues;
  items: CartItem[];
  wrapped: boolean;
  wrapFee: number;
  total: number;
}) {
  const section = requiresSection(values.purchaser?.grade) ? values.purchaser.section?.trim() : undefined;
  const rows: [string, React.ReactNode][] = [
    ["Name", values.purchaser?.fullName],
    ["Grade", `${values.purchaser?.grade}${section ? `, section ${section}` : ""}`],
    ["Phone", values.purchaser?.phone],
    ["Gift wrapping", wrapped ? `Yes, ${wrapFee > 0 ? formatETB(wrapFee) : "free"}` : "No"],
    ["Message", values.message?.trim() || "None"],
    ["Paid with", `${values.paymentMethod}, receipt attached`],
  ];

  return (
    <Dialog open={open} onClose={onClose} label="Review your order" size="md">
      <div className="p-5 sm:p-7">
        <h2 className="pr-12 font-serif text-3xl text-forest-deep">Check it twice</h2>
        <ul className="mt-5 space-y-2">
          {items.map(({ product, quantity }) => (
            <li key={product.id} className="flex justify-between gap-4">
              <span>
                {product.name} × {quantity}
              </span>
              <span className="shrink-0 tabular-nums">{formatETB(product.price * quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 divide-y divide-champagne/30 border-y border-champagne/40">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 py-2.5">
              <dt className="shrink-0 text-charcoal/75">{label}</dt>
              <dd className="min-w-0 break-words text-right font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 flex items-baseline justify-between text-forest-deep">
          <span className="font-serif text-xl">Total</span>
          <span className="text-2xl font-bold tabular-nums">{formatETB(total)}</span>
        </p>

        {error && (
          <p className="mt-4 flex items-start gap-2.5 rounded-xl border border-cranberry/40 bg-cranberry/5 p-3 text-cranberry" role="alert">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
            {error}
          </p>
        )}

        <div className="mt-6 grid gap-2">
          <Button fullWidth size="lg" variant="festive" loading={submitting} onClick={onConfirm}>
            {submitting ? "Placing your order" : error ? "Try again" : "Place order"}
          </Button>
          <Button fullWidth variant="ghost" onClick={onClose} disabled={submitting}>
            Go back and edit
          </Button>
        </div>
        <p className="mt-3 text-center text-sm text-charcoal/75">
          This website never charges you. The club checks your receipt before preparing the gift.
        </p>
      </div>
    </Dialog>
  );
}

/** Part of the first server response, so the page never opens on a bare loader. */
function CheckoutHeading() {
  return (
    <>
      <ButtonLink href="/#gifts" variant="ghost" size="md" className="-ml-4 px-4">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Keep shopping
      </ButtonLink>
      <h1 className="serif-display mt-2 text-4xl text-cranberry sm:text-5xl">Checkout</h1>
      <p className="mt-2 text-lg text-charcoal/80">
        No account needed. Send the payment, upload the receipt, and we do the rest.
      </p>
    </>
  );
}
