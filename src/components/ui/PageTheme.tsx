import type { PageKey } from "@/lib/transition";

// Marks the route root; design/tokens.css gives the whole document this page's ground (:root:has([data-page])).
export function PageTheme({ name }: { name: PageKey }) {
  return <span data-page={name} hidden />;
}
