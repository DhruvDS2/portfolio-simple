# RULES.md: hard rules

Breaking any of these fails the QA gate.

## Content
1. **No invented facts.** Every claim, number, date, name and link comes from `content/site.ts`, which only holds what Dhruv said. If a field says TODO, render nothing for it (hide the row or section). Never fill it with a guess.
2. The only school on the site is UT Dallas.
3. Metrics are shown exactly as written in the content file. No rounding up, no "over", no "+".
4. Resolution: say "documented" the 15 endpoints, never "built" or "developed".
5. ArgusLabs: Dhruv built the UI and explained the project; don't claim he wrote the backend.
6. No NYC imagery, subway-map styling or skyline. That's the other site.

## Design
7. Only token values from `design/tokens.css`. No raw hex, rgb, px font sizes, ms durations or cubic-beziers in components.
8. One accent element per screen. No gradients, drop shadows on cards, glassmorphism, emoji icons, or default shadcn styling.
9. Copy reference patterns, never reference assets: no logos, text or images from the Details sites.

## Engineering
10. Proven libraries over hand-rolled: GSAP (+ ScrollTrigger, SplitText), Lenis, @react-three/fiber, cobe, next/image. Ask the orchestrator before adding any other dependency.
11. **No drei `<Html>`** in the WebGL scene. All text overlays are regular DOM positioned over the canvas.
12. Every animated section has a reduced-motion path that shows the final state. Every WebGL view has a non-WebGL fallback.
13. No layout shift: every image has explicit dimensions.
14. Accessible: semantic landmarks, focus-visible rings, keyboard navigation for the menu and project cards, alt text from content, color contrast AA.

## Process
15. Work only inside this repo. No force-push, no deploys, no new accounts, never touch secrets or `.env*`.
16. Network only for package installs and localhost.
17. Never merge to `master` without Dhruv's approval. Integration branch is `next`.
18. Check what's already done before building. Skip DONE, finish PARTIAL, log CONFLICT.
