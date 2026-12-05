"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { site } from "@content/site";

export type Navigate = (href: string, title?: string) => void;

type Ctx = { navigate: Navigate; register: (handler: Navigate | null) => void };

const TransitionContext = createContext<Ctx | null>(null);

// PageTransition (shell) registers the animated handler. Until it does, navigate is a plain router push.
export function TransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const handler = useRef<Navigate | null>(null);
  const register = useCallback((fn: Navigate | null) => {
    handler.current = fn;
  }, []);
  const navigate = useCallback<Navigate>(
    (href, title) => {
      if (handler.current) handler.current(href, title ?? titleFor(href));
      else router.push(href);
    },
    [router],
  );
  const value = useMemo(() => ({ navigate, register }), [navigate, register]);
  return <TransitionContext.Provider value={value}>{children}</TransitionContext.Provider>;
}

export function useTransitionNav(): Navigate {
  const ctx = useContext(TransitionContext);
  if (!ctx) throw new Error("useTransitionNav needs TransitionProvider");
  return ctx.navigate;
}

export function useRegisterTransition(handler: Navigate) {
  const ctx = useContext(TransitionContext);
  useEffect(() => {
    ctx?.register(handler);
    return () => ctx?.register(null);
  }, [ctx, handler]);
}

export type PageKey = "intro" | "about" | "projects" | "experience" | "life" | "sayhi";

export function titleFor(href: string): string {
  const path = href.split(/[?#]/)[0];
  if (path === "/") return site.name;
  const nav = site.nav.find((n) => n.href === path);
  if (nav) return nav.label;
  const slug = path.match(/^\/projects\/([^/]+)/)?.[1];
  const project = slug ? site.projects.find((p) => p.slug === slug && !p.hidden) : undefined;
  return project?.title ?? site.name;
}
