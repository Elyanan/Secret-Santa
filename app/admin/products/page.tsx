"use client";

import { useMemo, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Eye,
  EyeOff,
  ImageOff,
  PackageSearch,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import type { Product } from "@/lib/types";
import { useAdminStore } from "@/components/admin/admin-store";
import { AdminPageHeader, DemoNote } from "@/components/admin/page-header";
import { ProductFormDialog } from "@/components/admin/product-form-dialog";
import { ProductImage } from "@/components/product/product-image";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/field";
import { formatETB } from "@/lib/money";
import { cn } from "@/lib/utils";

type StatusFilter = "active" | "published" | "hidden" | "unavailable" | "archived";

export default function AdminProductsPage() {
  const { products, archiveProduct, restoreProduct, deleteProduct } = useAdminStore();

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("active");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [archiving, setArchiving] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [working, setWorking] = useState(false);

  const active = products.filter((p) => !p.archivedAt);
  const archivedCount = products.length - active.length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const matchesQuery =
        q === "" || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      const isArchived = !!p.archivedAt;
      const matchesStatus =
        status === "archived"
          ? isArchived
          : !isArchived &&
            (status === "active" ||
              (status === "published" && p.published) ||
              (status === "hidden" && !p.published) ||
              (status === "unavailable" && !p.available));
      return matchesQuery && matchesStatus;
    });
  }, [products, query, status]);

  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (p: Product) => {
    setEditing(p);
    setFormOpen(true);
  };

  const confirmArchive = async () => {
    if (!archiving) return;
    setWorking(true);
    await archiveProduct(archiving.id);
    setWorking(false);
    setArchiving(null);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setWorking(true);
    await deleteProduct(deleting.id);
    setWorking(false);
    setDeleting(null);
  };

  return (
    <div>
      <AdminPageHeader
        title="Products"
        description={`${active.length} products · ${active.filter((p) => p.published).length} published${archivedCount ? ` · ${archivedCount} archived` : ""}`}
        action={
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" aria-hidden /> Add product
          </Button>
        }
      />
      <DemoNote />

      {/* Controls */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/75"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products…"
            aria-label="Search products"
            className="w-full rounded-full border border-charcoal/15 bg-white/70 py-2.5 pl-10 pr-4 text-sm focus:border-forest focus:outline-none focus:ring-2 focus:ring-champagne/40"
          />
        </div>
        <Select
          value={status}
          onChange={(e) => setStatus(e.target.value as StatusFilter)}
          aria-label="Filter by status"
          className="rounded-full sm:w-52"
        >
          <option value="active">All active products</option>
          <option value="published">Published</option>
          <option value="hidden">Drafts (unpublished)</option>
          <option value="unavailable">Unavailable</option>
          <option value="archived">Archived</option>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={PackageSearch}
          title={status === "archived" ? "No archived products" : "No products found"}
          description={
            status === "archived"
              ? "Archived products appear here and can be restored at any time."
              : "Try a different search, or add a new product."
          }
          action={
            status !== "archived" ? (
              <Button onClick={openAdd}>
                <Plus className="h-4 w-4" aria-hidden /> Add product
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-charcoal/10 bg-white/60">
          {/* Desktop table */}
          <table className="hidden w-full text-sm sm:table">
            <thead>
              <tr className="border-b hairline text-left text-xs uppercase tracking-wideish text-charcoal/75">
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Price</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y hairline">
              {filtered.map((p) => (
                <tr key={p.id} className={cn("align-middle", p.archivedAt && "opacity-70")}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <ProductImage product={p} thumb className="h-12 w-10 shrink-0 rounded-md" />
                      <span className="font-medium text-charcoal">{p.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-charcoal/70">{p.category}</td>
                  <td className="px-4 py-3 font-medium tabular-nums text-forest-deep">
                    {formatETB(p.price)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadges product={p} />
                  </td>
                  <td className="px-4 py-3">
                    <RowActions
                      product={p}
                      onEdit={() => openEdit(p)}
                      onArchive={() => setArchiving(p)}
                      onRestore={() => void restoreProduct(p.id)}
                      onDelete={() => setDeleting(p)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Mobile cards */}
          <ul className="divide-y hairline sm:hidden">
            {filtered.map((p) => (
              <li key={p.id} className={cn("flex gap-3 p-4", p.archivedAt && "opacity-70")}>
                <ProductImage product={p} thumb className="h-16 w-14 shrink-0 rounded-md" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-charcoal">{p.name}</p>
                  <p className="text-xs text-charcoal/75">
                    {p.category} · {formatETB(p.price)}
                  </p>
                  <div className="mt-2">
                    <StatusBadges product={p} />
                  </div>
                  <div className="mt-3">
                    <RowActions
                      product={p}
                      onEdit={() => openEdit(p)}
                      onArchive={() => setArchiving(p)}
                      onRestore={() => void restoreProduct(p.id)}
                      onDelete={() => setDeleting(p)}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ProductFormDialog open={formOpen} onClose={() => setFormOpen(false)} product={editing} />

      <ConfirmDialog
        open={!!archiving}
        onClose={() => !working && setArchiving(null)}
        onConfirm={confirmArchive}
        loading={working}
        title="Archive product?"
        description={`“${archiving?.name}” will be unpublished and hidden from the shop. Existing orders keep their records, and you can restore it later from the Archived filter.`}
        confirmLabel="Archive product"
      />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => !working && setDeleting(null)}
        onConfirm={confirmDelete}
        loading={working}
        title={`Delete ${deleting?.name ?? "product"}?`}
        description="It disappears from the shop, and its photos are deleted too. This cannot be undone. If anyone has already ordered it, it is archived instead so their order stays complete."
        confirmLabel={working ? "Deleting" : "Delete product"}
        danger
      />
    </div>
  );
}

function StatusBadges({ product }: { product: Product }) {
  if (product.archivedAt) {
    return (
      <Badge tone="muted">
        <Archive className="h-3 w-3" aria-hidden /> Archived
      </Badge>
    );
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      <Badge tone={product.published ? "success" : "muted"}>
        {product.published ? (
          <>
            <Eye className="h-3 w-3" aria-hidden /> Published
          </>
        ) : (
          <>
            <EyeOff className="h-3 w-3" aria-hidden /> Draft
          </>
        )}
      </Badge>
      {!product.available && <Badge tone="cranberry">Unavailable</Badge>}
      {(product.images?.length ?? 0) === 0 && (
        <Badge tone="warning">
          <ImageOff className="h-3 w-3" aria-hidden /> No photo
        </Badge>
      )}
      {product.isDemo && <Badge tone="champagne">Demo</Badge>}
    </div>
  );
}

function RowActions({
  product,
  onEdit,
  onArchive,
  onRestore,
  onDelete,
}: {
  product: Product;
  onEdit: () => void;
  onArchive: () => void;
  onRestore: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex items-center justify-end gap-1">
      {product.archivedAt ? (
        <ActionButton label={`Restore ${product.name}`} onClick={onRestore}>
          <ArchiveRestore className="h-4 w-4" aria-hidden />
        </ActionButton>
      ) : (
        <>
          <ActionButton label={`Edit ${product.name}`} onClick={onEdit}>
            <Pencil className="h-4 w-4" aria-hidden />
          </ActionButton>
          <ActionButton label={`Archive ${product.name}`} onClick={onArchive}>
            <Archive className="h-4 w-4" aria-hidden />
          </ActionButton>
        </>
      )}
      <ActionButton label={`Delete ${product.name}`} danger onClick={onDelete}>
        <Trash2 className="h-4 w-4" aria-hidden />
      </ActionButton>
    </div>
  );
}

function ActionButton({
  label,
  onClick,
  danger = false,
  children,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "flex h-11 w-11 items-center justify-center rounded-lg transition-colors",
        danger
          ? "text-charcoal/75 hover:bg-cranberry/10 hover:text-cranberry"
          : "text-charcoal/75 hover:bg-forest/8 hover:text-forest",
      )}
    >
      {children}
    </button>
  );
}
