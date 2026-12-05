import { useSyncExternalStore } from "react";

// One popover serves two triggers (the hero pill and the nav chip), so its open state and anchor live here.
// `gone` is true once the hero has left the viewport: the pill fades out and the nav chip expands.
type State = { open: boolean; gone: boolean; anchor: HTMLElement | null };

export const LOCATED_POPOVER_ID = "located-pop";
export const preloadLocated = () => import("./LocatedPopover");

let state: State = { open: false, gone: false, anchor: null };
const listeners = new Set<() => void>();

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

export function toggleLocated(anchor: HTMLElement) {
  if (!state.open) return set({ open: true, anchor });
  if (document.getElementById(LOCATED_POPOVER_ID)?.contains(document.activeElement)) anchor.focus({ preventScroll: true });
  set({ open: false });
}

export function closeLocated(returnFocus = false) {
  if (!state.open) return;
  if (returnFocus) state.anchor?.focus({ preventScroll: true });
  set({ open: false });
}

export function setHeroGone(gone: boolean) {
  if (state.gone !== gone) set({ gone });
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => void listeners.delete(cb);
};
const snapshot = () => state;

export const useLocated = () => useSyncExternalStore(subscribe, snapshot, snapshot);
