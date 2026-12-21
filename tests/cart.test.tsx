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

function Probe() {
  api = useCart();
  return (
    <div>
      <span data-testid="count">{api.count}</span>
      <span data-testid="subtotal">{api.subtotal}</span>
    </div>
  );
}

function setup() {
  render(
    <CartProvider>
      <Probe />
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
});
