"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { useAdminStore } from "@/components/admin/admin-store";
import { AdminPageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Select } from "@/components/ui/field";
import type { CategoryRow } from "@/lib/data/mappers";
import { cn } from "@/lib/utils";
import { categoryNameSchema, MAX_CATEGORY_NAME } from "@/lib/validation";

const countLabel = (n: number) => `${n} ${n === 1 ? "product" : "products"}`;

export default function AdminCategoriesPage() {
  const { categories, products, moveCategory, deleteCategory } = useAdminStore();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [deleting, setDeleting] = useState<CategoryRow | null>(null);
  const [moveTo, setMoveTo] = useState("");
  const [working, setWorking] = useState(false);
  const moving = useRef(false);

  // Archived products count too: they still belong to a category.
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    products.forEach((p) => map.set(p.category, (map.get(p.category) ?? 0) + 1));
    return map;
  }, [products]);
  const count = (c: CategoryRow | null) => (c ? (counts.get(c.name) ?? 0) : 0);

  const openForm = (c: CategoryRow | null) => {
    setEditing(c);
    setFormOpen(true);
  };

  const move = async (id: string, by: -1 | 1) => {
    if (moving.current) return;
    moving.current = true;
    await moveCategory(id, by);
    moving.current = false;
  };

  const others = categories.filter((c) => c.id !== deleting?.id);
  const inUse = count(deleting);

  const openDelete = (c: CategoryRow) => {
    setMoveTo(categories.find((x) => x.id !== c.id)?.id ?? "");
    setDeleting(c);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setWorking(true);
    await deleteCategory(deleting.id, inUse > 0 ? moveTo : undefined);
    setWorking(false);
    setDeleting(null);
  };

  return (
    <div>
      <AdminPageHeader
        title="Categories"
        description="The shop shows its filters in this order. A category appears there once it has a published product."
        action={
          <Button onClick={() => openForm(null)}>
            <Plus className="h-4 w-4" aria-hidden /> Add category
          </Button>
        }
      />

      {categories.length === 0 ? (
        <EmptyState
          icon={Tags}
          title="No categories yet"
          description="Every product needs a category. Add the first one to get started."
        />
      ) : (
        <ul className="divide-y hairline overflow-hidden rounded-2xl border border-charcoal/10 bg-white/60">
          {categories.map((c, i) => {
            // The last category cannot go while products still need it.
            const stuck = categories.length === 1 && count(c) > 0;
            return (
              <li key={c.id} className="flex items-center gap-2 py-2 pl-4 pr-2 sm:pr-4">
                <div className="min-w-0 flex-1">
                  <p className="break-words font-medium text-charcoal">{c.name}</p>
                  <p className="text-xs text-charcoal/75">{countLabel(count(c))}</p>
                </div>
                <div className="flex shrink-0 items-center sm:gap-1">
                  <IconButton label={`Move ${c.name} up`} disabled={i === 0} onClick={() => void move(c.id, -1)}>
                    <ArrowUp className="h-4 w-4" aria-hidden />
                  </IconButton>
                  <IconButton
                    label={`Move ${c.name} down`}
                    disabled={i === categories.length - 1}
                    onClick={() => void move(c.id, 1)}
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden />
                  </IconButton>
                  <IconButton label={`Rename ${c.name}`} onClick={() => openForm(c)}>
                    <Pencil className="h-4 w-4" aria-hidden />
                  </IconButton>
                  <IconButton label={`Delete ${c.name}`} danger disabled={stuck} onClick={() => openDelete(c)}>
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </IconButton>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <CategoryFormDialog open={formOpen} onClose={() => setFormOpen(false)} category={editing} />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => !working && setDeleting(null)}
        onConfirm={confirmDelete}
        loading={working}
        title={`Delete ${deleting?.name ?? "category"}?`}
        description={
          inUse > 0
            ? `${countLabel(inUse)} in this category, including any archived, will move to the one you choose. No product is deleted.`
            : "No products use this category. This cannot be undone."
        }
        confirmLabel={inUse > 0 ? "Move and delete" : "Delete category"}
        danger
      >
        {inUse > 0 && (
          <Field label="Move products to" htmlFor="cat-move">
            <Select id="cat-move" value={moveTo} onChange={(e) => setMoveTo(e.target.value)} disabled={working}>
              {others.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
        )}
      </ConfirmDialog>
    </div>
  );
}

function CategoryFormDialog({
  open,
  onClose,
  category,
}: {
  open: boolean;
  onClose: () => void;
  category: CategoryRow | null;
}) {
  const { categories, saveCategory } = useAdminStore();
  const [name, setName] = useState("");
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const running = useRef(false);

  useEffect(() => {
    if (!open) return;
    setName(category?.name ?? "");
    setError(undefined);
  }, [open, category]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (running.current) return;
    const parsed = categoryNameSchema.safeParse(name);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    const next = parsed.data;
    if (categories.some((c) => c.id !== category?.id && c.name.toLowerCase() === next.toLowerCase())) {
      return setError("There is already a category with that name");
    }
    if (next === category?.name) return onClose();

    running.current = true;
    setSaving(true);
    const ok = await saveCategory(category?.id ?? null, next);
    running.current = false;
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={saving ? () => undefined : onClose}
      label={category ? "Rename category" : "Add category"}
      size="md"
    >
      <form onSubmit={submit} className="p-6 sm:p-8" noValidate>
        <h2 className="pr-12 font-serif text-2xl font-light text-forest-deep">
          {category ? "Rename category" : "Add a category"}
        </h2>
        <Field
          label="Name"
          htmlFor="cat-name"
          required
          error={error}
          hint={category ? "Its products keep this category under the new name." : undefined}
          className="mt-6"
        >
          <Input
            id="cat-name"
            value={name}
            maxLength={MAX_CATEGORY_NAME}
            invalid={!!error}
            autoComplete="off"
            onChange={(e) => {
              setName(e.target.value);
              setError(undefined);
            }}
          />
        </Field>
        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {category ? "Save name" : "Add category"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function IconButton({
  label,
  onClick,
  danger = false,
  disabled = false,
  children,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "flex h-11 w-10 items-center justify-center rounded-lg text-charcoal/75 transition-colors disabled:pointer-events-none disabled:opacity-30 sm:w-11",
        danger ? "hover:bg-cranberry/10 hover:text-cranberry" : "hover:bg-forest/8 hover:text-forest",
      )}
    >
      {children}
    </button>
  );
}
