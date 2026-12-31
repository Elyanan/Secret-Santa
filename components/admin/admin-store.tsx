"use client";

/**
 * Administrator data store.
 *
 * Loads live data through the signed-in admin session (Row Level Security
 * enforces access) and exposes async mutations. Pages read from this context
 * exactly as before; every change is persisted to Supabase, then the affected
 * records are re-read so the UI always reflects the database.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import type {
  DashboardStats,
  FulfillmentStatus,
  Order,
  PaymentSettings,
  Product,
  ProductImage,
} from "@/lib/types";
import * as api from "@/lib/data/admin-api";
import type { CategoryRow } from "@/lib/data/mappers";
import { computeFinance } from "@/lib/finance";
import { MAX_IMAGES_PER_PRODUCT } from "@/lib/image";

export type ProductInput = api.ProductInput;

export interface Notice {
  id: number;
  tone: "success" | "error" | "info";
  message: string;
}

const EMPTY_SETTINGS: PaymentSettings = {
  telebirr: {
    method: "Telebirr",
    accountHolder: "",
    accountNumber: "",
    instructions: "",
    enabled: false,
    configured: false,
  },
  cbe: {
    method: "CBE",
    accountHolder: "",
    accountNumber: "",
    instructions: "",
    enabled: false,
    configured: false,
  },
  wrapFee: 0,
  wrapEnabled: false,
  orderingOpen: false,
  siteNote: "",
};

interface AdminStoreValue {
  status: "loading" | "ready" | "error";
  loadError?: string;
  identity: { email: string; displayName: string } | null;
  products: Product[];
  categories: CategoryRow[];
  orders: Order[];
  settings: PaymentSettings;
  wrapUnitCost: number;
  stats: DashboardStats;
  hasDemoData: boolean;
  refreshing: boolean;
  refresh: () => Promise<void>;
  // products
  saveProduct: (id: string | null, input: ProductInput) => Promise<Product | null>;
  archiveProduct: (id: string) => Promise<boolean>;
  restoreProduct: (id: string) => Promise<boolean>;
  deleteProduct: (id: string) => Promise<boolean>;
  setProductCost: (id: string, cost: number | null) => Promise<boolean>;
  uploadImages: (productId: string, files: File[]) => Promise<boolean>;
  removeImage: (productId: string, image: ProductImage) => Promise<boolean>;
  setPrimaryImage: (productId: string, imageId: string) => Promise<boolean>;
  // categories
  saveCategory: (id: string | null, name: string) => Promise<boolean>;
  /** Move a category one place up (-1) or down (1). */
  moveCategory: (id: string, by: -1 | 1) => Promise<boolean>;
  /** Products in the category are moved to `moveTo` first. */
  deleteCategory: (id: string, moveTo?: string) => Promise<boolean>;
  // orders / payments / fulfillment
  approvePayment: (id: string) => Promise<boolean>;
  rejectPayment: (id: string, reason?: string) => Promise<boolean>;
  setFulfillment: (id: string, status: FulfillmentStatus) => Promise<boolean>;
  // settings & maintenance
  updateSettings: (next: PaymentSettings) => Promise<boolean>;
  updateWrapUnitCost: (minor: number) => Promise<boolean>;
  purgeDemoData: () => Promise<boolean>;
  cleanupReceipts: () => Promise<boolean>;
  // feedback & session
  notice: Notice | null;
  notify: (tone: Notice["tone"], message: string) => void;
  dismissNotice: () => void;
  signOut: () => Promise<void>;
}

const AdminStoreContext = createContext<AdminStoreValue | null>(null);

export function AdminStoreProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [status, setStatus] = useState<AdminStoreValue["status"]>("loading");
  const [loadError, setLoadError] = useState<string>();
  const [identity, setIdentity] = useState<AdminStoreValue["identity"]>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [settings, setSettings] = useState<PaymentSettings>(EMPTY_SETTINGS);
  const [wrapUnitCost, setWrapUnitCost] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const noticeTimer = useRef<number | undefined>(undefined);
  const lastLoad = useRef(0);

  const notify = useCallback((tone: Notice["tone"], message: string) => {
    window.clearTimeout(noticeTimer.current);
    setNotice({ id: Date.now(), tone, message });
    noticeTimer.current = window.setTimeout(() => setNotice(null), tone === "error" ? 7000 : 4000);
  }, []);
  const dismissNotice = useCallback(() => setNotice(null), []);

  const handleError = useCallback(
    (err: unknown) => {
      if (err instanceof api.AdminApiError) {
        notify("error", err.message);
        if (err.sessionExpired) router.replace("/admin/login?error=expired");
      } else {
        notify("error", "Something went wrong. Please try again.");
      }
    },
    [notify, router],
  );

  const load = useCallback(async () => {
    const [id, cats, prods, ords, sets, wrapCost] = await Promise.all([
      api.getAdminIdentity(),
      api.fetchCategories(),
      api.fetchProducts(),
      api.fetchOrders(),
      api.fetchSettings(),
      api.fetchWrapUnitCost(),
    ]);
    setIdentity(id);
    setCategories(cats);
    setProducts(prods);
    setOrders(ords);
    setSettings(sets);
    setWrapUnitCost(wrapCost);
    lastLoad.current = Date.now();
  }, []);

  // Initial load.
  useEffect(() => {
    let cancelled = false;
    load()
      .then(() => !cancelled && setStatus("ready"))
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof api.AdminApiError && err.sessionExpired) {
          router.replace("/admin/login?error=expired");
          return;
        }
        setLoadError(err instanceof Error ? err.message : "Could not load the dashboard.");
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [load, router]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await load();
      setStatus("ready");
    } catch (err) {
      handleError(err);
    } finally {
      setRefreshing(false);
    }
  }, [load, handleError]);

  // Pick up new orders when the admin returns to the tab (throttled).
  useEffect(() => {
    const onFocus = () => {
      if (document.visibilityState === "visible" && Date.now() - lastLoad.current > 30_000) {
        void load().catch(() => undefined);
      }
    };
    document.addEventListener("visibilitychange", onFocus);
    return () => document.removeEventListener("visibilitychange", onFocus);
  }, [load]);

  // --- helpers ------------------------------------------------------------------
  const replaceProduct = (p: Product) =>
    setProducts((prev) => {
      const exists = prev.some((x) => x.id === p.id);
      return exists ? prev.map((x) => (x.id === p.id ? p : x)) : [...prev, p];
    });
  const replaceOrder = (o: Order) =>
    setOrders((prev) => prev.map((x) => (x.id === o.id ? o : x)));

  async function attempt<T>(fn: () => Promise<T>, success?: string): Promise<T | null> {
    try {
      const result = await fn();
      api.refreshStorefront();
      if (success) notify("success", success);
      return result;
    } catch (err) {
      handleError(err);
      return null;
    }
  }

  // --- products -------------------------------------------------------------------
  const saveProduct: AdminStoreValue["saveProduct"] = async (id, input) =>
    attempt(async () => {
      const saved = id
        ? await api.updateProduct(id, input, categories)
        : await api.createProduct(
            input,
            categories,
            Math.max(0, ...products.map((p) => p.displayOrder ?? 0)) + 1,
          );
      replaceProduct(saved);
      return saved;
    }, id ? "Product saved." : "Product created.");

  const archiveProduct: AdminStoreValue["archiveProduct"] = async (id) =>
    (await attempt(async () => replaceProduct(await api.archiveProduct(id)), "Product archived. It is hidden from the shop and can be restored.")) !== null;

  const restoreProduct: AdminStoreValue["restoreProduct"] = async (id) =>
    (await attempt(async () => replaceProduct(await api.restoreProduct(id)), "Product restored as an unpublished draft.")) !== null;

  const deleteProduct: AdminStoreValue["deleteProduct"] = async (id) =>
    (await attempt(async () => {
      const name = products.find((p) => p.id === id)?.name ?? "Product";
      const { outcome } = await api.deleteProduct(id);
      if (outcome === "deleted") {
        setProducts((prev) => prev.filter((p) => p.id !== id));
        notify("success", `${name} was deleted.`);
      } else {
        replaceProduct(await api.fetchProduct(id));
        notify("info", `${name} is part of past orders, so it was archived and removed from the shop instead.`);
      }
    })) !== null;

  const setProductCost: AdminStoreValue["setProductCost"] = async (id, cost) =>
    (await attempt(async () => {
      await api.setProductCost(id, cost);
      setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, cost: cost ?? undefined } : p)));
    }, "Cost saved.")) !== null;

  const uploadImages: AdminStoreValue["uploadImages"] = async (productId, files) =>
    (await attempt(async () => {
      let current = products.find((p) => p.id === productId)?.images ?? [];
      if (current.length + files.length > MAX_IMAGES_PER_PRODUCT) {
        throw new api.AdminApiError(`A product can have at most ${MAX_IMAGES_PER_PRODUCT} photos.`);
      }
      for (const file of files) {
        await api.uploadProductImage(productId, file, current);
        current = [...current, { path: "", url: "", isPrimary: current.length === 0 }];
      }
      replaceProduct(await api.fetchProduct(productId));
    }, files.length > 1 ? "Photos uploaded." : "Photo uploaded.")) !== null;

  const removeImage: AdminStoreValue["removeImage"] = async (productId, image) =>
    (await attempt(async () => {
      const remaining = products.find((p) => p.id === productId)?.images ?? [];
      await api.removeProductImage(productId, image, remaining);
      replaceProduct(await api.fetchProduct(productId));
    }, "Photo removed.")) !== null;

  const setPrimaryImage: AdminStoreValue["setPrimaryImage"] = async (productId, imageId) =>
    (await attempt(async () => {
      await api.setPrimaryImage(productId, imageId);
      replaceProduct(await api.fetchProduct(productId));
    }, "Main photo updated.")) !== null;

  // --- categories -----------------------------------------------------------------
  /** Products carry their category's name, so keep them in step. */
  const recategorize = (from: string | undefined, to: string | undefined) => {
    if (from == null || to == null || from === to) return;
    setProducts((prev) => prev.map((p) => (p.category === from ? { ...p, category: to } : p)));
  };
  const categoryName = (id?: string) => categories.find((c) => c.id === id)?.name;

  const saveCategory: AdminStoreValue["saveCategory"] = async (id, name) =>
    (await attempt(async () => {
      if (id) {
        await api.renameCategory(id, name);
        recategorize(categoryName(id), name);
      } else {
        await api.createCategory(name, Math.max(0, ...categories.map((c) => c.display_order)) + 1);
      }
      setCategories(await api.fetchCategories());
    }, id ? "Category renamed." : "Category added.")) !== null;

  const moveCategory: AdminStoreValue["moveCategory"] = async (id, by) =>
    (await attempt(async () => {
      const at = categories.findIndex((c) => c.id === id);
      const to = at + by;
      if (at < 0 || to < 0 || to >= categories.length) return;
      const next = [...categories];
      [next[at], next[to]] = [next[to], next[at]];
      await api.reorderCategories(next);
      setCategories(await api.fetchCategories());
    })) !== null;

  const deleteCategory: AdminStoreValue["deleteCategory"] = async (id, moveTo) =>
    (await attempt(async () => {
      await api.deleteCategory(id, moveTo);
      recategorize(categoryName(id), categoryName(moveTo));
      setCategories(await api.fetchCategories());
    }, "Category deleted.")) !== null;

  // --- orders ---------------------------------------------------------------------
  const approvePayment: AdminStoreValue["approvePayment"] = async (id) =>
    (await attempt(async () => {
      await api.approvePayment(id);
      replaceOrder(await api.fetchOrder(id));
    }, "Payment approved. The order is ready to prepare.")) !== null;

  const rejectPayment: AdminStoreValue["rejectPayment"] = async (id, reason) =>
    (await attempt(async () => {
      await api.rejectPayment(id, reason);
      replaceOrder(await api.fetchOrder(id));
    }, "Payment rejected.")) !== null;

  const setFulfillment: AdminStoreValue["setFulfillment"] = async (id, next) =>
    (await attempt(async () => {
      await api.setFulfillment(id, next);
      replaceOrder(await api.fetchOrder(id));
    }, `Status updated to “${next}”.`)) !== null;

  // --- settings -------------------------------------------------------------------
  const updateSettings: AdminStoreValue["updateSettings"] = async (next) =>
    (await attempt(async () => {
      await api.saveSettings(next);
      setSettings(await api.fetchSettings());
    }, "Settings saved.")) !== null;

  const updateWrapUnitCost: AdminStoreValue["updateWrapUnitCost"] = async (minor) =>
    (await attempt(async () => {
      await api.saveWrapUnitCost(minor);
      setWrapUnitCost(minor);
    }, "Wrapping cost saved.")) !== null;

  const purgeDemoData: AdminStoreValue["purgeDemoData"] = async () =>
    (await attempt(async () => {
      const r = await api.purgeDemoData();
      await load();
      notify(
        "success",
        `Removed ${r.products} demo products and ${r.orders} demo orders.` +
          (r.archived ? ` ${r.archived} more were in real orders, so they were archived.` : ""),
      );
    })) !== null;

  const cleanupReceipts: AdminStoreValue["cleanupReceipts"] = async () =>
    (await attempt(async () => {
      const n = await api.cleanupOrphanReceipts();
      notify(
        "success",
        n === 0 ? "No abandoned receipts found." : `Deleted ${n} abandoned receipt${n === 1 ? "" : "s"}.`,
      );
    })) !== null;

  const signOut = useCallback(async () => {
    await api.signOut();
    router.replace("/admin/login");
    router.refresh();
  }, [router]);

  // --- derived --------------------------------------------------------------------
  const stats = useMemo<DashboardStats>(() => {
    const finance = computeFinance(orders, products, wrapUnitCost);
    const count = (s: FulfillmentStatus) => orders.filter((o) => o.fulfillmentStatus === s).length;
    return {
      totalOrders: orders.length,
      pendingVerification: orders.filter(
        (o) => o.paymentStatus === "Pending" && o.fulfillmentStatus !== "Cancelled",
      ).length,
      confirmedPayments: orders.filter((o) => o.paymentStatus === "Confirmed").length,
      preparing: count("Preparing Gift"),
      readyForDelivery: count("Ready for Delivery"),
      delivered: count("Delivered"),
      confirmedSales: finance.revenue,
    };
  }, [orders, products, wrapUnitCost]);

  const hasDemoData = useMemo(
    () => products.some((p) => p.isDemo) || orders.some((o) => o.isDemo),
    [products, orders],
  );

  const value: AdminStoreValue = {
    status,
    loadError,
    identity,
    products,
    categories,
    orders,
    settings,
    wrapUnitCost,
    stats,
    hasDemoData,
    refreshing,
    refresh,
    saveProduct,
    archiveProduct,
    restoreProduct,
    deleteProduct,
    setProductCost,
    uploadImages,
    removeImage,
    setPrimaryImage,
    saveCategory,
    moveCategory,
    deleteCategory,
    approvePayment,
    rejectPayment,
    setFulfillment,
    updateSettings,
    updateWrapUnitCost,
    purgeDemoData,
    cleanupReceipts,
    notice,
    notify,
    dismissNotice,
    signOut,
  };

  return <AdminStoreContext.Provider value={value}>{children}</AdminStoreContext.Provider>;
}

export function useAdminStore(): AdminStoreValue {
  const ctx = useContext(AdminStoreContext);
  if (!ctx) throw new Error("useAdminStore must be used within AdminStoreProvider");
  return ctx;
}
