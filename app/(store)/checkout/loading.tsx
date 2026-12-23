import { StarLoader } from "@/components/festive/decor";

export default function Loading() {
  return (
    <div role="status" className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-cranberry">
      <StarLoader className="h-12 w-12 text-champagne" />
      <p className="font-serif text-2xl">Wrapping things up</p>
    </div>
  );
}
