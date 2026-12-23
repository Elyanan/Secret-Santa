import { describe, expect, it } from "vitest";
import { pickSurprise } from "@/lib/surprise";
import type { Product } from "@/lib/types";

const gift = (id: string, extra: Partial<Product> = {}): Product => ({
  id,
  name: id,
  price: 100,
  description: "",
  category: "Watches",
  available: true,
  published: true,
  createdAt: "",
  ...extra,
});

describe("pickSurprise", () => {
  it("returns nothing when no gift can be ordered", () => {
    const shop = [
      gift("a", { available: false }),
      gift("b", { published: false }),
      gift("c", { archivedAt: "2026-12-01" }),
    ];
    expect(pickSurprise([], [])).toBeNull();
    expect(pickSurprise(shop, [])).toBeNull();
  });

  it("shows every gift once before repeating, and never twice in a row", () => {
    const shop = ["a", "b", "c", "d"].map((id) => gift(id));
    let seen: string[] = [];
    const picks: string[] = [];
    for (let i = 0; i < 400; i++) {
      const next = pickSurprise(shop, seen)!;
      picks.push(next.pick.id);
      seen = next.seen;
    }
    expect(new Set(picks.slice(0, 4)).size).toBe(4);
    expect(picks.some((id, i) => id === picks[i - 1])).toBe(false);
  });

  it("copes with a single gift and with random() at its limits", () => {
    expect(pickSurprise([gift("a")], ["a"])!.pick.id).toBe("a");
    expect(pickSurprise([gift("a"), gift("b")], [], () => 0.9999999)!.pick.id).toBe("b");
    expect(pickSurprise([gift("a"), gift("b")], [], () => 1)!.pick.id).toBe("b");
  });
});
