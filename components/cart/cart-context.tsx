"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { CartItem, Product } from "@/lib/types";
import { reconcileCart } from "@/lib/cart-reconcile";

const STORAGE_KEY = "ss-cart-v1";
const WRAP_KEY = "ss-wrap-v1";
/** Largest quantity of one gift the order function accepts. */
export const MAX_QUANTITY = 99;

export interface CartToast {
  id: number;
  tone: "added" | "limit" | "notice";
  product?: Product;
  message: string;
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotal: number; // minor units
  isOpen: boolean;
  hydrated: boolean;
  toast: CartToast | null;
  /** Whether the customer asked for gift wrapping (off by default). */
  giftWrap: boolean;
  setGiftWrap: (on: boolean) => void;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
  /** Replace all lines (used to refresh prices/availability from the server). */
  replaceItems: (items: CartItem[]) => void;
  /** Compare the cart with the live shop; returns a message if it changed. */
  syncWithShop: (live: Product[]) => string | null;
  dismissToast: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function readStoredItems(raw: string | null): CartItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as CartItem[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (i) =>
          i?.product?.id &&
          typeof i.product.price === "number" &&
          Number.isInteger(i.quantity) &&
          i.quantity > 0,
      )
      .map((i) => ({ ...i, quantity: Math.min(i.quantity, MAX_QUANTITY) }));
  } catch {
    return [];
  }
}

function store(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage may be unavailable (private mode); the cart still works in memory.
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [giftWrap, setGiftWrap] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<CartToast | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const toastId = useRef(0);
  // The latest lines, readable synchronously so rapid taps never miscount.
  const current = useRef<CartItem[]>([]);

  const commit = useCallback((next: CartItem[]) => {
    current.current = next;
    setItems(next);
  }, []);

  useEffect(() => {
    try {
      commit(readStoredItems(window.localStorage.getItem(STORAGE_KEY)));
      setGiftWrap(window.localStorage.getItem(WRAP_KEY) === "1");
    } catch {
      // ignore unavailable storage
    }
    setHydrated(true);

    // Keep other open tabs of the shop in step.
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) commit(readStoredItems(e.newValue));
      if (e.key === WRAP_KEY) setGiftWrap(e.newValue === "1");
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.clearTimeout(timer.current);
    };
  }, [commit]);

  // Persist after hydration so stored data is never clobbered.
  useEffect(() => {
    if (hydrated) store(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);
  useEffect(() => {
    if (hydrated) store(WRAP_KEY, giftWrap ? "1" : "0");
  }, [giftWrap, hydrated]);

  const show = useCallback((next: Omit<CartToast, "id">, ms: number) => {
    window.clearTimeout(timer.current);
    setToast({ ...next, id: ++toastId.current });
    timer.current = window.setTimeout(() => setToast(null), ms);
  }, []);
  const dismissToast = useCallback(() => setToast(null), []);

  const openCart = useCallback(() => {
    setToast(null);
    setIsOpen(true);
  }, []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback(
    (product: Product, quantity = 1) => {
      const prev = current.current;
      const held = prev.find((i) => i.product.id === product.id)?.quantity ?? 0;
      const next = Math.min(held + quantity, MAX_QUANTITY);
      if (next === held) {
        show({ tone: "limit", product, message: `You already have the most we can add (${MAX_QUANTITY}).` }, 4000);
        return;
      }
      commit(
        held
          ? prev.map((i) => (i.product.id === product.id ? { product, quantity: next } : i))
          : [...prev, { product, quantity: next }],
      );
      show(
        next < held + quantity
          ? { tone: "limit", product, message: `Added up to the limit of ${MAX_QUANTITY}.` }
          : { tone: "added", product, message: "Added to your cart" },
        3000,
      );
    },
    [commit, show],
  );

  const removeItem = useCallback(
    (id: string) => commit(current.current.filter((i) => i.product.id !== id)),
    [commit],
  );

  const updateQuantity = useCallback(
    (id: string, quantity: number) =>
      commit(
        quantity <= 0
          ? current.current.filter((i) => i.product.id !== id)
          : current.current.map((i) =>
              i.product.id === id ? { ...i, quantity: Math.min(quantity, MAX_QUANTITY) } : i,
            ),
      ),
    [commit],
  );

  const clear = useCallback(() => {
    commit([]);
    setGiftWrap(false);
  }, [commit]);

  const syncWithShop = useCallback(
    (live: Product[]) => {
      const r = reconcileCart(current.current, live);
      if (!r.changed) return null;
      commit(r.items);
      const parts: string[] = [];
      if (r.removed.length) {
        const one = r.removed.length === 1;
        parts.push(`${r.removed.join(", ")} ${one ? "is" : "are"} no longer available, so we removed ${one ? "it" : "them"}`);
      }
      if (r.repriced.length) parts.push(`the price of ${r.repriced.join(", ")} has changed`);
      return parts.length ? `Your cart was updated: ${parts.join("; ")}.` : null;
    },
    [commit],
  );

  const { count, subtotal } = useMemo(
    () =>
      items.reduce(
        (acc, i) => ({
          count: acc.count + i.quantity,
          subtotal: acc.subtotal + i.product.price * i.quantity,
        }),
        { count: 0, subtotal: 0 },
      ),
    [items],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items, count, subtotal, isOpen, hydrated, toast, giftWrap, setGiftWrap, openCart, closeCart,
      addItem, removeItem, updateQuantity, clear, replaceItems: commit, syncWithShop, dismissToast,
    }),
    [
      items, count, subtotal, isOpen, hydrated, toast, giftWrap, openCart, closeCart,
      addItem, removeItem, updateQuantity, clear, commit, syncWithShop, dismissToast,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}
