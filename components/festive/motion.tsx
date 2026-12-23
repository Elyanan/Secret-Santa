"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

type Watcher = (visible: boolean) => void;
const watchers = new WeakMap<Element, Watcher>();
let observer: IntersectionObserver | null = null;

/** One shared observer for the whole page. */
function watch(el: Element, fn: Watcher): () => void {
  if (typeof IntersectionObserver === "undefined") {
    fn(true);
    return () => undefined;
  }
  observer ??= new IntersectionObserver(
    (entries) => entries.forEach((e) => watchers.get(e.target)?.(e.isIntersecting)),
    { rootMargin: "0px 0px -6% 0px" },
  );
  watchers.set(el, fn);
  observer.observe(el);
  return () => {
    watchers.delete(el);
    observer?.unobserve(el);
  };
}

/** Pauses every looping decoration inside it while it is off-screen. */
export function Ambient({
  className,
  children,
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return watch(el, (visible) => {
      el.dataset.idle = String(!visible);
    });
  }, []);
  return (
    <div ref={ref} className={className} {...rest}>
      {children}
    </div>
  );
}

/** Fades content up once, the first time it scrolls into view. */
export function Reveal({
  as: Tag = "div",
  delay = 0,
  className,
  children,
}: {
  as?: "div" | "li" | "article" | "section";
  delay?: number;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const stop = watch(el, (visible) => {
      if (!visible) return;
      el.classList.add("is-in");
      stop();
    });
    return stop;
  }, []);
  return (
    <Tag
      ref={ref as never}
      className={cn("reveal", className)}
      style={delay ? ({ "--delay": `${delay}ms` } as React.CSSProperties) : undefined}
    >
      {children}
    </Tag>
  );
}
