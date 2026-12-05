// Hook-free constants, safe to import from server components.
// The site has two layouts: desktop (at least 900px wide AND landscape) and phone (everything else, incl. upright tablets).
export const DESKTOP_QUERY = "(min-width: 900px) and (orientation: landscape)";
export const MOBILE_QUERY = `not all and ${DESKTOP_QUERY}`;

// The Projects deck's one pinned ScrollTrigger; its start is deck step 0 (About's glide lands there).
export const DECK_TRIGGER_ID = "projects-deck";
// Each shown project has an anchor at its card's deck step; /projects/<slug> and Tab focus land there.
export const deckAnchorId = (slug: string) => `deck-${slug}`;

export const PRELOADER_SEEN_KEY = "ds-preloader-seen";
