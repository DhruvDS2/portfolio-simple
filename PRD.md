# PRD: portfolio-simple

## What it is
Dhruv Sharma's recruiting portfolio: a fast, dark, multi-page personal site that a recruiter or engineer can understand in 10 seconds and remember a week later. It ships before the 3D NYC site and stays live as the dependable version.

## Who it's for
1. **Recruiters and hiring managers** for SWE, Forward Deployed Engineer, ML and GTM engineering internships (Summer 2027). They skim. They need: who he is, what he's built, where he's worked, how to reach him, the résumé.
2. **Engineers** at target companies (Dime, Sapien, Flint, Melius and similar). They click into projects and want real architecture and real numbers.
3. **Friends and community** who want the personal side.

## Goals
- In the first 5 seconds: name, what he builds, that he's open to Summer 2027 roles, and a résumé link.
- Each featured project shows the problem, what he built, how it works and real results, with links.
- Experience shows growth over time, including teaching and leadership (Kumon → ACM Mentor), not just jobs.
- The personal side (places lived, SF, basketball, hiking, music, cooking) makes him memorable.
- It feels crafted: a few strong motion moments, no template look, colour per page.
- One long scroll tells the whole story in order (Intro → About → Projects → Experience → Life → Say hi); a Menu pill opens a side panel to jump to any section (FINAL-LAYOUT).
- /about reads professional first (what he builds, where he worked); the personal side lives on /life and in the closing globe.

## Non-goals
- No NYC theme, subway map or 3D city (that's the other site).
- No blog or CMS. No analytics beyond Vercel's basic ones. No contact form; an email copy button is enough.
- The on-site AI agent that answers questions about Dhruv is out of scope for v1 (planned later).

## Pages
| Route | Purpose | Reference |
|---|---|---|
| `/` | One long scroll: Intro (photo, name, pitch, labels, links) → (01) About (one-liner, Toolkit / Recently / Currently, dot-grid world map with Places / Journey) → (02) Projects (dark; CSS 3D cylinder of project cards + an accessible list) → (03) Experience (year dial) → (04) Life (scattered photos, On repeat, Playing, Currently) → (05) Say hi (half height: Copy email + socials) | Stas Bondar, Segerman, Vault-style cylinder, Neverhack, Telha Clarke |
| `/about`, `/projects`, `/experience`, `/life`, `/say-hi`, `/contact` | Redirect to `/#about` … `/#hi` | n/a |
| `/projects/[slug]` | Case study per project; "← back" returns to `/#projects` | Flabbergast |
Global: Homerun preloader; a Menu pill fixed top-right that opens an Exo Ape side panel (the only navigation); calm grays with one dusk-blue accent and a dark Projects section, the page ground cross-fading between sections; Lenis smooth scroll and buttery, interruptible motion everywhere (see DESIGN.md "Smoothness rules").

## Success criteria
- Lighthouse mobile: Performance ≥ 85, Accessibility ≥ 95, SEO ≥ 95.
- LCP < 2.5s on a mid-range phone; no layout shift on load.
- Every page works with reduced motion and without WebGL.
- Every TODO in `content/site.ts` is either filled by Dhruv or hidden. Nothing invented ships.

## Deadline
v1 live by end of **Tue Nov 24, 2026** if the 3D site isn't ready. Polish after.
