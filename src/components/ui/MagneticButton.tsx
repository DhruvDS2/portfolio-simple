"use client";

import { useRef, type MouseEvent, type ReactNode } from "react";
import { useMagnetic } from "@/lib/motion";
import { Link } from "./Link";

// FINAL-LAYOUT-V2 #3 magnetic button (Copy email, Take a look, Menu, Résumé, socials, CTAs, case-study controls).
// The whole button is pulled toward the pointer (useMagnetic); on hover a --btn-fill circle (--accent, or --text-base on
// Projects) fills up from translateY(76%) and the label swaps to --text-on-accent over --t-fill. Desktop fine pointer
// only; touch and reduced motion get a plain button with the same fill on focus. A real <a> when `href` is given (internal links go through the transition, external
// ones open in a new tab with ↗, both via ui/Link).
type Props = {
  children: ReactNode;
  href?: string;
  onClick?: (e: MouseEvent<HTMLElement>) => void;
  className?: string;
  label?: string; // aria-label when the visible content isn't enough
  variant?: "outline" | "solid" | "ghost";
  type?: "button" | "submit";
  size?: "md" | "sm";
};

const base =
  "group/mag relative inline-flex font-sans items-center justify-center overflow-hidden rounded-pill isolate select-none " +
  "transition-[color,border-color] duration-(--t-fill) ease-(--ease) focus-visible:outline-(--focus) focus-visible:outline-offset-4";

const variants = {
  outline: "border border-line-strong text-text hover:text-on-accent focus-visible:text-on-accent",
  solid: "bg-text text-(--text-inverse) hover:text-on-accent focus-visible:text-on-accent", // near-black on light grounds, white on Projects
  ghost: "text-text hover:text-on-accent focus-visible:text-on-accent",
};

const sizes = { md: "px-6 py-3 text-body", sm: "px-4 py-2 text-small" };

export function MagneticButton({ children, href, onClick, className = "", label, variant = "outline", type = "button", size = "md" }: Props) {
  const root = useRef<HTMLElement | null>(null);
  const text = useRef<HTMLSpanElement | null>(null);
  useMagnetic(root, text);

  const inner = (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[-10%] top-0 -z-1 aspect-square translate-y-[76%] rounded-full bg-btn-fill transition-transform duration-(--t-smooth) ease-(--ease) group-hover/mag:translate-y-[-20%] group-focus-visible/mag:translate-y-[-20%] motion-reduce:transition-none"
        data-fill
      />
      <span ref={text} className="relative inline-flex items-center gap-2">
        {children}
      </span>
    </>
  );
  const cls = `${base} ${sizes[size]} ${variants[variant]} ${className}`;

  if (href) {
    return (
      <span ref={(el) => void (root.current = el)} className="inline-flex">
        <Link href={href} aria-label={label} className={cls} onClick={onClick as ((e: MouseEvent<HTMLAnchorElement>) => void) | undefined}>
          {inner}
        </Link>
      </span>
    );
  }
  return (
    <button ref={(el) => void (root.current = el)} type={type} aria-label={label} className={cls} onClick={onClick}>
      {inner}
    </button>
  );
}
