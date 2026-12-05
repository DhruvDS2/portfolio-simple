import { useSyncExternalStore } from "react";
import { scrollTo } from "./scroll";
import { dur } from "./motion";
import type { SectionId } from "./sections";

// FINAL-LAYOUT nav store: the Menu pill is the only thing that opens the side panel.
type State = { open: boolean };
let state: State = { open: false };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function set(open: boolean) {
  if (state.open === open) return;
  state = { open };
  emit();
}

const openNav = () => set(true);
export const closeNav = () => set(false);
export const toggleNav = () => set(!state.open);

function subscribeNav(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function getNavState(): State {
  return state;
}

export function useNav() {
  const s = useSyncExternalStore(subscribeNav, getNavState, getNavState);
  return { open: s.open, toggle: toggleNav, close: closeNav, openNav };
}

// Glides to a section (lib/scroll: --t-smooth on --ease, cancelled by the reader's input); ms 0 or reduced motion jump.
// Resolves true once it lands. Never uses native scrollIntoView.
export function scrollToSection(id: SectionId, ms: number = dur.tSmooth * 1000): Promise<boolean> {
  const el = document.getElementById(id);
  if (!el) return Promise.resolve(false);
  return scrollTo(el, { duration: ms / 1000 });
}
