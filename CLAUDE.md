# CLAUDE.md — Portfolio redesign

This folder is a git clone of `rahulbhimani0708/rahulbhimani0708.github.io` (Rahul Bhimani's GitHub Pages portfolio).

## The job
Rebuild the site from scratch as a one-page, scroll-driven portfolio with a three.js particle scene, exactly as specified in **`docs/DESIGN.md`**. Read that file fully before doing anything.

## Rules
- Work on the `redesign` branch. Never push to `main` until Rahul says the acceptance checklist in `docs/DESIGN.md` has passed.
- Before the first change, tag the current `main` as `v2024`.
- Build in the six phases listed under "Build plan for Claude Code", one phase at a time. Stop after each phase so Rahul can check it with `npm run dev`.
- Use only the copy, facts, links and stats in `docs/DESIGN.md`. Do not invent stats, testimonials, URLs or claims. Where something is missing, leave a `TODO(rahul):` comment in `src/content/`.
- All site text and project data live in `src/content/*.ts`, not hard-coded in components.
- Stack: Vite + TypeScript + three + gsap (ScrollTrigger, SplitText) + lenis + plain CSS. No Tailwind, no UI framework.
- Keep the performance budget and reduced-motion / no-WebGL fallbacks from the spec.
