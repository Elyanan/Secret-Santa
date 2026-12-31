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

/** Categories an administrator adds or renames fall back to a gift. */
export const CATEGORY_ICONS: Partial<Record<string, LucideIcon>> = {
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
