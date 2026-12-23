"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertCircle, KeyRound, LogIn } from "lucide-react";
import { Wordmark } from "@/components/layout/wordmark";
import { Field, Input } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

const NOTICES: Record<string, string> = {
  forbidden:
    "This account is not an administrator. Please sign in with the administrator account.",
  expired: "Your session has expired. Please sign in again.",
};

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    NOTICES[params.get("error") ?? ""] ?? null,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setSubmitting(true);
    setError(null);

    const supabase = getSupabaseBrowserClient();
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (authError) {
      setSubmitting(false);
      setPassword("");
      setError(
        /rate|too many/i.test(authError.message)
          ? "Too many sign-in attempts. Please wait a few minutes and try again."
          : "Incorrect email or password.",
      );
      return;
    }

    // Authorisation (not just authentication): must be the registered admin.
    const { data: isAdmin } = await supabase.rpc("is_admin");
    if (!isAdmin) {
      await supabase.auth.signOut();
      setSubmitting(false);
      setPassword("");
      setError(NOTICES.forbidden);
      return;
    }

    const next = params.get("next");
    router.replace(next && next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
    router.refresh();
  };

  return (
    <div className="rounded-2xl bg-ivory p-7 text-charcoal shadow-lift">
      <h1 className="font-serif text-2xl font-light text-forest-deep">Sign in</h1>
      <p className="mt-1 text-sm text-charcoal/75">Manage products, orders and payments.</p>

      {error && (
        <div
          className="mt-5 flex items-start gap-2.5 rounded-lg border border-cranberry/25 bg-cranberry/5 p-3 text-sm text-cranberry"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            inputMode="email"
            required
          />
        </Field>
        <Field label="Password" htmlFor="password">
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </Field>
        <Button type="submit" fullWidth size="lg" loading={submitting}>
          {!submitting && <LogIn className="h-4 w-4" aria-hidden />}
          {submitting ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-charcoal/75">
        Administrator access only. Accounts are created by the site owner — there is no public
        registration.
      </p>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-screen flex-col bg-forest-deep text-ivory">
      <div className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 text-center">
            <div className="inline-block">
              <Wordmark tone="light" />
            </div>
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-champagne/15 px-3 py-1 text-xs font-medium uppercase tracking-wideish text-champagne">
              <KeyRound className="h-3.5 w-3.5" aria-hidden /> Administrator
            </p>
          </div>

          <Suspense fallback={<div className="h-80 rounded-2xl bg-ivory/90" />}>
            <LoginForm />
          </Suspense>

          <div className="mt-6 text-center">
            <Link href="/" className="text-sm text-ivory/85 transition-colors hover:text-champagne">
              ← Back to storefront
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
