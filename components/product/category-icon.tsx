import {
  Candy,
  Gem,
  Gift,
  Glasses,
  KeyRound,
  type LucideIcon,
  NotebookPen,
  Sparkles,
  SprayCan,
  Watch,
} from "lucide-react";
import type { ProductCategory } from "@/lib/types";

export const CATEGORY_ICONS: Record<ProductCategory, LucideIcon> = {
  Watches: Watch,
  Perfumes: SprayCan,
  Bracelets: Sparkles,
  Necklaces: Gem,
  Accessories: Glasses,
  Chocolates: Candy,
  Stationery: NotebookPen,
  Keychains: KeyRound,
  "Gift Sets": Gift,
};
