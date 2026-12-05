function rawToken(name: string): string {
  if (typeof window === "undefined") return "";
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

// Lengths in rem (or calc / clamp / min / max) scale with html's font-size on desktop, so they are resolved to px
// through a hidden element on every read, never cached: callers parseFloat the result and expect px.
const SCALED = /^-?[\d.]+rem$|^(calc|clamp|min|max)\(/;
let probe: HTMLElement | null = null;

function toPx(name: string): string {
  if (!probe?.isConnected) {
    probe = document.createElement("div");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText = "position:absolute;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none";
    document.body.appendChild(probe);
  }
  probe.style.marginLeft = `var(${name})`;
  return getComputedStyle(probe).marginLeft;
}

export function readToken(name: string): string {
  const raw = rawToken(name);
  return SCALED.test(raw) ? toPx(name) : raw;
}

export function tokenSeconds(name: string): number {
  const raw = rawToken(name);
  const n = parseFloat(raw);
  if (Number.isNaN(n)) return 0;
  return raw.endsWith("ms") ? n / 1000 : n;
}

// Returns [r, g, b] in 0..1 for a color token (hex or functional notation).
export function tokenRGB(name: string): [number, number, number] {
  const raw = rawToken(name);
  if (raw.startsWith("#")) {
    const hex = raw.slice(1);
    const full = hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex.slice(0, 6);
    const v = parseInt(full, 16);
    return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
  }
  const parts = (raw.match(/[\d.]+/g) ?? []).map(Number);
  return [(parts[0] ?? 0) / 255, (parts[1] ?? 0) / 255, (parts[2] ?? 0) / 255];
}
