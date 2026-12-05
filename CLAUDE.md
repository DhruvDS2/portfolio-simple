# CLAUDE.md: read this first

You are building **portfolio-simple**, Dhruv Sharma's recruiting portfolio. It is separate from the 3D NYC site in `~/personal-projects/dhruv-portfolio`. Do not copy its look, code or NYC theme.

Read in this order before touching code:
1. `PRD.md`: what the site is for
2. `RULES.md`: hard rules (breaking one fails the gate)
3. `design/tokens.css`: the look
4. `ARCHITECTURE.md`: stack, folders, contracts
5. `PROGRESS.md`: what's done

## Working rules
- **Check before you build.** Look at the code and a real render. If something is done, skip it. If it's partial, finish only the missing part. Never redo finished work.
- Stay inside your lane's owned paths. Shared contracts (`content/site.ts` types, `design/tokens.css`, `src/lib/*`, `src/components/ui/*`) change only through the orchestrator.
- All copy comes from `content/site.ts`. All styling values come from tokens.
- Code style: plain, readable, no comments unless something is truly non-obvious, no needless abstraction.
- Log every decision you make that isn't in the docs to `docs/gates/decisions.md` (one line: date, lane, decision, why).
- Update `PROGRESS.md` when a task is done (one line, with the commit hash).
