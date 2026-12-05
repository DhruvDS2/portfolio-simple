import { PROJECT_PATH, slugOf } from "./data";

// The URL is the open project. A tap pushes /projects/<slug> (Next keeps the page mounted and usePathname follows);
// closing pops it, or replaces it with "/" when the page was opened on a project URL, so the browser back button
// closes it too.

let tapped: string | null = null;
let popping = false; // a history.back() from closing hasn't landed yet

export function openProject(slug: string) {
  if (popping) {
    window.addEventListener("popstate", () => openProject(slug), { once: true });
    return;
  }
  const url = PROJECT_PATH + slug;
  if (window.location.pathname === url) return;
  tapped = slug;
  if (slugOf(window.location.pathname)) window.history.replaceState({ panel: slug }, "", url);
  else window.history.pushState({ panel: slug }, "", url);
}

export function closeProject() {
  if (popping || !slugOf(window.location.pathname)) return;
  if ((window.history.state as { panel?: string } | null)?.panel) {
    popping = true;
    window.addEventListener("popstate", () => (popping = false), { once: true });
    window.history.back();
  } else window.history.replaceState({}, "", "/");
}

// True once for the slug a tap just opened (it grows at once; one opened from its URL waits for its card).
export function takeTapped(slug: string): boolean {
  const was = tapped === slug;
  tapped = null;
  return was;
}
