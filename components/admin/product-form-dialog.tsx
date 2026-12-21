"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Loader2, Star, Trash2 } from "lucide-react";
import type { Product, ProductCategory, ProductImage } from "@/lib/types";
import { PRODUCT_CATEGORIES } from "@/lib/types";
import { productFormSchema, type ProductFormValues } from "@/lib/validation";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea, CheckboxRow } from "@/components/ui/field";
import { toMajor, toMinor } from "@/lib/money";
import { cn } from "@/lib/utils";
import {
  ACCEPTED_IMAGE_EXT,
  MAX_IMAGES_PER_PRODUCT,
  validateProductImage,
} from "@/lib/image";
import { useAdminStore } from "./admin-store";

interface QueuedPhoto {
  key: string;
  file: File;
  preview: string;
}

const EMPTY: ProductFormValues = {
  name: "",
  category: "" as ProductCategory,
  price: undefined as unknown as number,
  cost: undefined,
  description: "",
  image: undefined,
  available: true,
  published: false,
};

/**
 * Create / edit a product. For an existing product, photo changes are saved
 * immediately (upload, remove, choose main photo). For a new product, photos
 * are queued with local previews and uploaded once the product is created.
 */
export function ProductFormDialog({
  open,
  onClose,
  product: productProp,
}: {
  open: boolean;
  onClose: () => void;
  product: Product | null;
}) {
  const { products, saveProduct, uploadImages, removeImage, setPrimaryImage, notify } =
    useAdminStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [queued, setQueued] = useState<QueuedPhoto[]>([]);
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  // Always show the freshest copy of the product (photos update live).
  const product = useMemo(
    () => (productProp ? products.find((p) => p.id === productProp.id) ?? productProp : null),
    [productProp, products],
  );
  const savedImages: ProductImage[] = product?.images ?? [];

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: EMPTY,
  });

  useEffect(() => {
    if (!open) return;
    setPhotoError(null);
    setQueued((prev) => {
      prev.forEach((q) => URL.revokeObjectURL(q.preview));
      return [];
    });
    if (productProp) {
      reset({
        name: productProp.name,
        category: productProp.category,
        price: toMajor(productProp.price),
        cost: productProp.cost != null ? toMajor(productProp.cost) : undefined,
        description: productProp.description,
        image: undefined,
        available: productProp.available,
        published: productProp.published,
      });
    } else {
      reset(EMPTY);
    }
  }, [open, productProp, reset]);

  // Release object URLs on unmount.
  useEffect(
    () => () => queued.forEach((q) => URL.revokeObjectURL(q.preview)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const available = watch("available");
  const published = watch("published");
  const totalPhotos = savedImages.length + queued.length;

  const onFiles = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    setPhotoError(null);
    const files = Array.from(list);
    if (fileRef.current) fileRef.current.value = "";

    if (totalPhotos + files.length > MAX_IMAGES_PER_PRODUCT) {
      setPhotoError(`A product can have at most ${MAX_IMAGES_PER_PRODUCT} photos.`);
      return;
    }
    for (const f of files) {
      const err = validateProductImage(f);
      if (err) {
        setPhotoError(`${f.name}: ${err}`);
        return;
      }
    }

    if (product) {
      setPhotoBusy(true);
      await uploadImages(product.id, files);
      setPhotoBusy(false);
    } else {
      setQueued((prev) => [
        ...prev,
        ...files.map((file) => ({
          key: `${file.name}-${file.size}-${Math.random()}`,
          file,
          preview: URL.createObjectURL(file),
        })),
      ]);
    }
  };

  const removeSaved = async (img: ProductImage) => {
    if (!product) return;
    setPhotoBusy(true);
    await removeImage(product.id, img);
    setPhotoBusy(false);
  };

  const makePrimary = async (img: ProductImage) => {
    if (!product || !img.id || img.isPrimary) return;
    setPhotoBusy(true);
    await setPrimaryImage(product.id, img.id);
    setPhotoBusy(false);
  };

  const removeQueued = (key: string) =>
    setQueued((prev) => {
      const q = prev.find((x) => x.key === key);
      if (q) URL.revokeObjectURL(q.preview);
      return prev.filter((x) => x.key !== key);
    });

  const submit = async (values: ProductFormValues) => {
    // Products without photos are allowed; the storefront shows an elegant
    // category placeholder until a photo is added.
    setSaving(true);
    const saved = await saveProduct(product?.id ?? null, {
      name: values.name.trim(),
      category: values.category as ProductCategory,
      price: toMinor(values.price),
      cost: values.cost != null && !Number.isNaN(values.cost) ? toMinor(values.cost) : undefined,
      description: values.description.trim(),
      available: values.available,
      published: values.published,
    });
    if (saved && !product && queued.length > 0) {
      const ok = await uploadImages(
        saved.id,
        queued.map((q) => q.file),
      );
      if (!ok) {
        notify(
          "error",
          "The product was created but some photos failed to upload. Open it again to retry.",
        );
      }
    }
    setSaving(false);
    if (saved) onClose();
  };

  const busy = saving || photoBusy;

  return (
    <Dialog
      open={open}
      onClose={busy ? () => undefined : onClose}
      label={product ? "Edit product" : "Add product"}
      size="lg"
    >
      <form onSubmit={handleSubmit(submit)} className="p-6 sm:p-8" noValidate>
        <h2 className="font-serif text-2xl font-light text-forest-deep">
          {product ? "Edit product" : "Add a product"}
        </h2>
        {product?.archivedAt && (
          <p className="mt-2 rounded-lg bg-charcoal/5 px-3 py-2 text-xs text-charcoal/60">
            This product is archived. Restore it from the product list before publishing.
          </p>
        )}

        <div className="mt-6 space-y-4">
          {/* Photos */}
          <Field
            label="Product photos"
            hint={`Up to ${MAX_IMAGES_PER_PRODUCT} photos (JPG, PNG, WebP or AVIF). Photos are resized and optimised automatically. The starred photo is shown first.`}
            error={photoError ?? undefined}
          >
            <div className="flex flex-wrap gap-3">
              {savedImages.map((img) => (
                <div
                  key={img.id ?? img.path}
                  className={cn(
                    "group relative h-24 w-24 overflow-hidden rounded-xl border bg-ivory-warm",
                    img.isPrimary ? "border-forest ring-2 ring-forest/30" : "border-charcoal/15",
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt={img.alt ?? ""} className="h-full w-full object-cover" />
                  <div className="absolute inset-x-0 bottom-0 flex justify-between bg-charcoal/55 p-1">
                    <button
                      type="button"
                      onClick={() => void makePrimary(img)}
                      disabled={busy || img.isPrimary}
                      aria-label={img.isPrimary ? "Main photo" : "Make main photo"}
                      title={img.isPrimary ? "Main photo" : "Make main photo"}
                      className="flex h-7 w-7 items-center justify-center rounded-full text-ivory hover:bg-ivory/20 disabled:opacity-100"
                    >
                      <Star
                        className={cn("h-3.5 w-3.5", img.isPrimary && "fill-champagne text-champagne")}
                        aria-hidden
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeSaved(img)}
                      disabled={busy}
                      aria-label="Remove photo"
                      title="Remove photo"
                      className="flex h-7 w-7 items-center justify-center rounded-full text-ivory hover:bg-cranberry/80 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </div>
                </div>
              ))}

              {queued.map((q, i) => (
                <div
                  key={q.key}
                  className={cn(
                    "relative h-24 w-24 overflow-hidden rounded-xl border bg-ivory-warm",
                    savedImages.length === 0 && i === 0
                      ? "border-forest ring-2 ring-forest/30"
                      : "border-charcoal/15",
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={q.preview} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeQueued(q.key)}
                    disabled={busy}
                    aria-label="Remove photo"
                    className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-charcoal/60 text-ivory hover:bg-cranberry"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
              ))}

              {totalPhotos < MAX_IMAGES_PER_PRODUCT && (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={busy}
                  className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-charcoal/25 text-xs text-charcoal/55 transition-colors hover:border-forest hover:text-forest disabled:opacity-50"
                >
                  {photoBusy ? (
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
                  ) : (
                    <ImagePlus className="h-5 w-5" aria-hidden />
                  )}
                  {photoBusy ? "Saving…" : "Add photo"}
                </button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept={ACCEPTED_IMAGE_EXT}
                multiple
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                onChange={(e) => void onFiles(e.target.files)}
              />
            </div>
          </Field>

          <Field label="Name" htmlFor="pf-name" required error={errors.name?.message}>
            <Input id="pf-name" invalid={!!errors.name} maxLength={80} {...register("name")} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category" htmlFor="pf-cat" required error={errors.category?.message}>
              <Select id="pf-cat" invalid={!!errors.category} {...register("category")}>
                <option value="" disabled>
                  Select category
                </option>
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Price (ETB)" htmlFor="pf-price" required error={errors.price?.message}>
              <Input
                id="pf-price"
                type="number"
                step="0.01"
                min="0"
                inputMode="decimal"
                invalid={!!errors.price}
                {...register("price", { valueAsNumber: true })}
              />
            </Field>
          </div>

          <Field
            label="Internal cost (ETB, optional)"
            htmlFor="pf-cost"
            hint="Used only for the internal profit calculation — never shown publicly."
            error={errors.cost?.message}
          >
            <Input
              id="pf-cost"
              type="number"
              step="0.01"
              min="0"
              inputMode="decimal"
              invalid={!!errors.cost}
              {...register("cost", {
                setValueAs: (v) => (v === "" || v == null ? undefined : Number(v)),
              })}
            />
          </Field>

          <Field label="Description" htmlFor="pf-desc" required error={errors.description?.message}>
            <Textarea id="pf-desc" invalid={!!errors.description} maxLength={600} {...register("description")} />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <CheckboxRow
              label="Available"
              description="Out-of-stock products can't be ordered."
              checked={available}
              onChange={(v) => setValue("available", v, { shouldDirty: true })}
            />
            <CheckboxRow
              label="Published"
              description="Only published products appear on the storefront."
              checked={published}
              onChange={(v) => setValue("published", v, { shouldDirty: true })}
            />
          </div>
        </div>

        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>
            {product && !isDirty ? "Close" : "Cancel"}
          </Button>
          <Button type="submit" loading={saving} disabled={photoBusy}>
            {product ? "Save changes" : "Add product"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
