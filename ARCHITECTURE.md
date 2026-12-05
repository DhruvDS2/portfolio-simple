# ARCHITECTURE.md

## Stack
- **Next.js 15** (App Router, TypeScript, static export where possible), deployed to **Vercel** by Dhruv.
- **Tailwind CSS v4** with the theme mapped to CSS variables from `design/tokens.css` (no raw values in classes).
- **GSAP** with ScrollTrigger and SplitText for reveals, scramble, dial rotation and page wipes.
- **Lenis** smooth scroll, synced to ScrollTrigger in one provider.
- **@react-three/fiber** (+ three) for the Projects fly-through only. Loaded with `next/dynamic`, `ssr: false`.
- **cobe** for the About dotted globe (tiny WebGL, markers, phi/theta control).
- **next/font** for Geist, Geist Mono and Instrument Serif.
- **Playwright** for screenshots and smoke tests.

## Folders
```
content/site.ts            all copy, links, media paths (frozen types)
design/tokens.css          all design values (frozen)
public/media/              photos, project media, résumé PDF
src/app/
  layout.tsx               fonts, providers, header, footer, transition overlay
  page.tsx                 Intro
  about/page.tsx
  projects/page.tsx
  projects/[slug]/page.tsx (generateStaticParams from content)
  experience/page.tsx
  life/page.tsx
  say-hi/page.tsx
src/components/
  ui/                      shared primitives (orchestrator-owned): Label, Button, Chip, Link, Media, Section, Grain
  shell/                   Header, Preloader, PageTransition, ReturnHome, Footer
  intro/  about/  projects/  experience/  life/  sayhi/
src/lib/
  motion.ts                durations/easings read from tokens, reduced-motion helper
  scroll.tsx               Lenis + ScrollTrigger provider
  scramble.ts              text scramble helper
  seed.ts                  seeded random for scattered layouts
tests/                     Playwright specs + screenshot script
docs/                      runs, gates, decisions
```

## Contracts (Phase 0, then frozen)
- `content/site.ts` types: `Project`, `ExperienceEntry`, `Place`, `LifeItem`, `Media`, `Link`.
- `design/tokens.css` variables, plus `src/lib/motion.ts` exporting `dur`, `ease`, `stagger`, `prefersReducedMotion()`.
- `src/components/ui/*` props.
- Route list and nav order: About, Projects, Experience, Life, Say Hi.
- `PageTransition` API: `navigate(href, title)`.

## How the pieces fit
- `layout.tsx` mounts: `ScrollProvider` (Lenis) → `Header` → `PageTransition` overlay → page → `Footer` (not on `/`) → `Preloader` (first visit). Home navigation is the page cards (`src/lib/cards.ts`, FEEDBACK-6); there is no menu.
- Pages are server components that pass content into client components for motion.
- WebGL views mount only when visible (IntersectionObserver), pause offscreen, and fall back to DOM lists when WebGL is missing, reduced motion is on, or the viewport is under 768px.
- Media placeholders: until a real file exists, `Media` renders a neutral `--bg-raised` block with the alt text in mono, so layouts can be built now.

## Performance budget
- First-load JS per route ≤ 180 KB gzip (Projects route may lazy-load three up to +250 KB).
- Images AVIF/WebP via next/image; project textures ≤ 1024px.
- DPR capped at 1.5 in WebGL.
