"use client";

import { useEffect } from "react";
import { CloudOff } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

/** Shown when the store's data can't be loaded (e.g. network or database). */
export default function StoreError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the class of failure only — never user data.
    console.error("Storefront failed to load", error.digest ?? error.name);
  }, [error]);

  return (
    <div className="site-container py-24">
      <EmptyState
        icon={CloudOff}
        title="We couldn’t load the gift shop"
        description="Something went wrong while loading the store. Please check your connection and try again in a moment. Your cart is saved on this device."
        action={
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button onClick={reset}>Try again</Button>
            <ButtonLink href="/" variant="outline">
              Back to home
            </ButtonLink>
          </div>
        }
      />
    </div>
  );
}
