import { describe, expect, it, beforeEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { CartProvider, useCart } from "@/components/cart/cart-context";
import type { Product } from "@/lib/types";

const productA: Product = {
  id: "a",
  name: "Gift A",
  price: 20000,
  description: "",
  category: "Watches",
  available: true,
  published: true,
  createdAt: "",
};

const productB: Product = {
  ...productA,
  id: "b",
  name: "Gift B",
  price: 15000,
};

let api: ReturnType<typeof useCart>;

function Probe({ onRender }: { onRender: (cart: ReturnType<typeof useCart>) => void }) {
  const cart = useCart();
  onRender(cart);
  return (
    <div>
      <span data-testid="count">{cart.count}</span>
      <span data-testid="subtotal">{cart.subtotal}</span>
    </div>
  );
}

function setup() {
  render(
    <CartProvider>
      <Probe onRender={(cart) => (api = cart)} />
    </CartProvider>,
  );
}

describe("cart context", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("adds items and accumulates quantity for the same product", () => {
    setup();
    act(() => api.addItem(productA));
    act(() => api.addItem(productA, 2));
    expect(screen.getByTestId("count").textContent).toBe("3");
    expect(screen.getByTestId("subtotal").textContent).toBe("60000");
  });

  it("tracks multiple distinct products", () => {
    setup();
    act(() => api.addItem(productA));
    act(() => api.addItem(productB));
    expect(screen.getByTestId("count").textContent).toBe("2");
    expect(screen.getByTestId("subtotal").textContent).toBe("35000");
  });

  it("updates and removes quantities", () => {
    setup();
    act(() => api.addItem(productA, 2));
    act(() => api.updateQuantity("a", 5));
    expect(screen.getByTestId("count").textContent).toBe("5");
    act(() => api.updateQuantity("a", 0)); // 0 removes
    expect(screen.getByTestId("count").textContent).toBe("0");
  });

  it("persists the cart to localStorage", () => {
    setup();
    act(() => api.addItem(productA, 2));
    const raw = window.localStorage.getItem("ss-cart-v1");
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw as string)[0].quantity).toBe(2);
  });

  it("clears the cart", () => {
    setup();
    act(() => api.addItem(productA));
    act(() => api.clear());
    expect(screen.getByTestId("count").textContent).toBe("0");
  });

  it("counts every tap, even several within one render", () => {
    setup();
    act(() => {
      for (let i = 0; i < 10; i++) api.addItem(productA);
    });
    expect(screen.getByTestId("count").textContent).toBe("10");
  });

  it("stops at 99 of one gift and says so", () => {
    setup();
    act(() => api.addItem(productA, 98));
    act(() => api.addItem(productA, 5));
    expect(api.count).toBe(99);
    expect(api.toast?.tone).toBe("limit");
    act(() => api.addItem(productA));
    expect(api.count).toBe(99);
    act(() => api.updateQuantity("a", 500));
    expect(api.count).toBe(99);
  });

  it("leaves gift wrapping off until asked, and remembers the choice", () => {
    setup();
    expect(api.giftWrap).toBe(false);
    act(() => api.setGiftWrap(true));
    expect(window.localStorage.getItem("ss-wrap-v1")).toBe("1");
    act(() => api.clear());
    expect(api.giftWrap).toBe(false);
  });

  it("drops gifts that left the shop and refreshes prices", () => {
    setup();
    act(() => api.addItem(productA));
    act(() => api.addItem(productB));
    let message: string | null = null;
    act(() => {
      message = api.syncWithShop([{ ...productB, price: 16000 }]);
    });
    expect(api.items.map((i) => [i.product.id, i.product.price])).toEqual([["b", 16000]]);
    expect(message).toContain("Gift A is no longer available");
    expect(message).toContain("price of Gift B");
  });

  it("ignores damaged stored data", () => {
    window.localStorage.setItem("ss-cart-v1", '{"not":"a list"}');
    setup();
    expect(api.count).toBe(0);
  });
});
