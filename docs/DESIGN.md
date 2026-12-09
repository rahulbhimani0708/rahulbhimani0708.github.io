# Portfolio Redesign — Design Document

Dec 9, 2026 · Rahul Bhimani · Live version: https://claude.ai/artifact/3H3JmU7RPniBS4o5gze4YW

## Overview

The redesign replaces the 2024 four-page Tailwind site with a one-page, scroll-driven portfolio. A single three.js scene sits behind the content and changes shape as the visitor moves from AI to quantum to teaching. The site should show Rahul as an engineer who works at the edge of AI and quantum, ships real products through Aillegent, and teaches others to do the same.

**Goals**

1. Within 5 seconds a visitor knows three things: Head of AI at Aillegent, quantum AI engineer, AI instructor.
2. Turn visitors into contacts. The target audiences are clients for AI engineering work, institutes booking training, and partners or investors looking at Aillegent products.
3. Look like the work of someone who builds hard systems. The 3D motion is the proof, so it has to run smoothly on a mid-range laptop and degrade cleanly on phones.

**Audiences**

| Audience | What they need to find | Primary action |
| --- | --- | --- |
| Businesses hiring AI engineering | Shipped products, stack, how to engage | Book a call / send brief |
| Training institutes and companies | Courses taught, formats, hours | Request a training programme |
| Partners, investors, recruiters | Aillegent, quantum depth, credibility | Email / LinkedIn |

**What changes from the current site**

| Current (2024) | New |
| --- | --- |
| 4 separate HTML pages, nav bar rendered twice | One long page with anchored sections, plus a project detail route |
| Hero: founder of SkillSync.ai | Hero: Head of AI at Aillegent, quantum AI engineer, instructor |
| Generic AI stock photos in /resources | Live three.js scenes; no stock imagery |
| Every Demo and GitHub button points to # | Each project card links to something real, or the button is hidden |
| Skill bars with percentages (Python 95%) | Skills shown as a capability map, with no self-scored percentages |
| Unverified stats (5+ years, 15+ projects, 1000+ students, 10+ technologies) | Only figures Rahul confirms; see Open items |
| No quantum work at all | A dedicated Quantum section |
| Contact form with no backend | Working form (Formspree or similar) plus direct email |
| © 2024 | Year rendered by script |

## Positioning and content

The one-line positioning is: **Rahul Bhimani builds AI systems that reason, and the quantum-era infrastructure they will run on.** Every section below proves one part of that line. The copy is a first draft for Rahul to edit; Claude Code should paste it in as written and not invent new claims.

### Hero

- Eyebrow: `Head of AI, Aillegent · Quantum AI Engineer · AI Instructor`
- Headline: **I build AI that reasons — and the quantum-safe systems it runs on.**
- Sub-line: Agentic AI, LLM engineering and quantum computing, shipped as real products at Aillegent and taught to the next wave of builders.
- Buttons: `See the work` (scrolls to Work) · `Start a project` (scrolls to Contact)
- Small status chip: `Open to AI engineering and training engagements`

### Aillegent (Head of AI)

- Heading: **Aillegent — where the research ships.**
- Body: Co-founder and Head of AI at [Aillegent](https://aillegent.com). I lead the AI architecture behind our products and client builds, and run Aillegent AI Labs, our research arm.
- Three cards:
  1. **AI Labs** — applied research in agentic AI, self-improving models and quantum ML.
  2. **09AZ** — AI question-paper generation for schools and coaching centres.
  3. **Client engineering** — custom AI agents, LLM apps and automation for businesses.
- Link: `Visit aillegent.com →`
- Slot for 2–3 client testimonials (quotes supplied by Rahul; leave hidden until real quotes exist).

### Quantum

- Heading: **Quantum, hands-on.**
- Body: I design and run quantum circuits on real IBM quantum hardware with Qiskit and OpenQASM, and work on the security side of the quantum shift.
- Four tiles:
  1. **Circuits on IBM hardware** — Qiskit and OpenQASM circuits validated on real devices, not only simulators.
  2. **Google Quantum AI — Verifiable Quantum Circuit Compilation** — competition entry on Kaggle.
  3. **PQVault Prime** — a file and key vault engine built on several post-quantum cryptography methods; Rust core, web showcase.
  4. **Low-cost QKD research** — working toward quantum key distribution over 50+ km at a fraction of commercial cost.

### Work (projects)

A filterable grid: All · AI Agents · LLMs · Quantum · Products. Each card holds a title, one-line outcome, stack tags and up to two links. A link appears only when its URL is real.

| Project | Category | One-line outcome | Links |
| --- | --- | --- | --- |
| 09AZ | Products | AI question papers for schools and coaching centres | Product site (to confirm) |
| PQVault Prime | Quantum | Post-quantum file and key vault, Rust core | Demo (to confirm) |
| Quantum circuit compilation (Kaggle) | Quantum | Google Quantum AI competition entry | Kaggle profile |
| Agentic AI platform | AI Agents | Multi-agent system with shared memory and reasoning traces | GitHub (to confirm) |
| Fine-tuned LLMs for education | LLMs | CBSE/NCERT AI tutor using LoRA + RAG | GitHub (to confirm) |
| Knowledge-graph chatbot | LLMs | RAG + knowledge graph for explainable answers | GitHub (to confirm) |
| AI-powered ERP on Raspberry Pi | Products | Forecasting, billing and AI assistant at the edge | GitHub (to confirm) |

### Teaching

- Heading: **I teach builders.**
- Body: I design and deliver hands-on programmes in LLMs, agentic AI and Claude, for students, working professionals and corporate teams.
- Programme cards:
  1. **Claude AI for Work & Productivity** — 8 sessions, 12 hours, non-technical (via Inspizone).
  2. **Building with Claude & Claude Code** — 15 sessions, 30 hours, technical and API-focused (via Inspizone).
  3. **AIDLC: AI-Driven Development Life Cycle** — 20 hours online, from Claude to Claude Code.
  4. **Corporate Claude AI enablement** — 20-hour programme for managers and team leads.
- Button: `Book a training programme`

### Capabilities

Replaces the skill bars. Four groups, plain tags, no percentages:

- **AI & LLMs:** PyTorch, Hugging Face, LoRA/QLoRA, DPO, SFT, RAG, vision-language models
- **Agents:** Claude Agent SDK, Claude Code, LangGraph, CrewAI, AutoGen, MCP
- **Quantum:** Qiskit, OpenQASM, IBM Quantum, post-quantum cryptography, QKD
- **Shipping:** Python, Rust, TypeScript, FastAPI, Flask, React, Supabase, Docker, AWS, GCP

### Contact

- Heading: **Have something hard to build?**
- Body: Tell me what you're working on. I reply within 24 hours.
- Form fields: Name, Email, Organisation, Type (AI engineering · Training · Quantum / security · Partnership · Other), Message.
- Direct: email (rahulbhimani367@gmail.com until Open item 6 is decided), [LinkedIn](https://www.linkedin.com/in/rahul-bhimani-926828284/), [GitHub](https://github.com/rahulbhimani0708), [Kaggle](https://kaggle.com/rahulbhimani).
- Footer: `© <current year> Rahul Bhimani · Built with three.js`

## Information architecture

The site is one scrolling page of seven sections. Each section has a matching state of the 3D scene, a URL hash and a nav item. Old URLs (`about.html`, `projects.html`, `contact.html`) stay as tiny redirect pages so existing links and search results keep working.

| # | Section | Anchor | Height | 3D scene state | Main action |
| --- | --- | --- | --- | --- | --- |
| 1 | Hero | `#top` | 100vh | Particle cloud forms Rahul's name, then relaxes into a field | See the work |
| 2 | Aillegent | `#aillegent` | ~150vh, pinned | Particles connect into a living neural network | Visit aillegent.com |
| 3 | Quantum | `#quantum` | ~200vh, pinned | Network collapses into a Bloch sphere, then a 5-qubit circuit lattice | Open a quantum project |
| 4 | Work | `#work` | auto | Scene dims to a slow starfield; cards get 3D tilt | Open a project |
| 5 | Teaching | `#teaching` | ~120vh | Constellation: one bright node teaching many smaller nodes | Book a programme |
| 6 | Capabilities | `#stack` | auto | Orbiting tag rings around a core | none |
| 7 | Contact | `#contact` | 100vh | Everything gathers into one glowing point | Send message |

**Navigation**

- Fixed top bar, one instance only (the current site renders it twice): logo mark `RB` at left; Aillegent, Quantum, Work, Teaching, Contact; a `Let's talk` button at right.
- The active section is highlighted as you scroll. On mobile the links collapse into a full-screen menu.
- A thin progress line along the top edge shows scroll position.

**Project detail**

- Clicking a Work card opens a full-screen overlay at `#work/<slug>` with problem, approach, stack, outcome, links, and 1–3 screenshots or a short loop video.
- Back button and Esc close it and return to the same scroll position.

## Visual design system

The look is a dark lab: near-black space, one cool signal colour for AI, one warm colour for quantum, and very clean type on top. The 3D scene carries the drama, so the UI itself stays quiet and flat.

**Colour tokens** (CSS custom properties in `src/styles/tokens.css`)

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#05060A` | Page background, three.js clear colour |
| `--surface` | `#0D1017` at 72% opacity + 12px backdrop blur | Cards, nav bar, overlay |
| `--line` | `rgba(255,255,255,0.08)` | Card borders, dividers |
| `--text` | `#EDEFF5` | Body and headings |
| `--text-dim` | `#8A93A6` | Secondary text, captions |
| `--signal` | `#5B8CFF` (electric blue) | AI accent: links, active nav, neural network glow |
| `--quantum` | `#B26BFF` (violet) | Quantum accent: Bloch sphere, qubit nodes |
| `--heat` | `#FF7A45` (amber) | Rare highlight: CTAs, the contact "point" |

Rule: one accent per section. Aillegent and Work use `--signal`, Quantum uses `--quantum`, and `--heat` appears only on primary buttons and the final contact scene.

**Typography**

- Display: **Space Grotesk** 600/700, tight tracking (-0.02em). Hero headline `clamp(2.75rem, 7vw, 6rem)`.
- Body: **Inter** 400/500, 17px base, 1.6 line height, max 68 characters per line.
- Mono: **JetBrains Mono** 400 for eyebrows, tags, stats and code-like labels (`Qiskit`, `OpenQASM`).
- Load fonts self-hosted through `@fontsource` packages, so no Google Fonts request is needed.

**Spacing and layout**

- 8px base scale: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128.
- 12-column grid, max content width 1200px, 24px gutters; on mobile, 1 column with 20px side padding.
- Section padding: 128px top and bottom on desktop, 80px on mobile.

**Components**

- **Glass card:** `--surface`, 1px `--line` border, 16px radius. On hover the border picks up the section accent at 40%, plus a 3D tilt of up to 6° that follows the pointer.
- **Tag:** mono, 12px, 6px 10px padding, 999px radius, `--line` border.
- **Primary button:** `--heat` fill, dark text, 12px radius, magnetic hover (moves up to 6px toward the pointer).
- **Ghost button:** transparent, `--line` border, text turns accent on hover.
- **Section eyebrow:** mono, uppercase, 12px, accent colour, prefixed by a section number (`02 / AILLEGENT`).
- **Stat chip:** a large mono number with a small label. Use only figures Rahul confirms.

## 3D and motion design

The core idea is **one particle system that keeps changing shape**. A single full-screen three.js canvas (`position: fixed`, behind the content) holds about 12,000 points on desktop. Scroll progress morphs those same points from one target shape to the next, so the story reads as one continuous transformation from AI to quantum to people, never as separate animations.

### How the morph works

- Build every shape ahead of time as a `Float32Array` of 12,000 xyz positions: `name`, `field`, `network`, `bloch`, `lattice`, `constellation`, `rings`, `point`.
- A custom `ShaderMaterial` takes two position attributes (`aFrom`, `aTo`) and a `uMorph` uniform from 0 to 1. The vertex shader blends between them with a per-particle delay (`aSeed`), so points arrive in a wave rather than all at once. Add 3D simplex-noise drift (`uTime`) so nothing is ever perfectly still.
- On a section change, swap `aFrom` to the current blend, set `aTo` to the next shape, and let GSAP ScrollTrigger drive `uMorph` with `scrub: 1` on pinned sections.
- Fragment shader: soft round points with additive blending. Colour lerps between `--signal` and `--quantum` through a `uHue` uniform.
- Post-processing: an `UnrealBloomPass` (strength 0.8, radius 0.4, threshold 0.2), plus a subtle vignette and film grain in one final pass. Desktop only.

### Scene by scene

| Section | Target shape | Motion | Interaction |
| --- | --- | --- | --- |
| Hero | `name`: points sampled from "RAHUL BHIMANI" drawn to an offscreen canvas | On load, a random cloud assembles into the name over 2.2s (`expo.out`), holds 1s, then relaxes into `field` | Pointer pushes particles away within a radius of about 120px (repulsion in the shader) |
| Aillegent | `network`: about 60 hub nodes in 4 layers; remaining points sit along the edges | Light pulses travel along the edges from layer to layer; each Aillegent card lights up one layer as it scrolls in | Hovering a card brightens its layer |
| Quantum, part 1 | `bloch`: points on a sphere surface, plus x/y/z axes | Pinned. A state vector arrow rotates around the sphere as you scroll; colour shifts to `--quantum` | Drag to orbit the sphere (OrbitControls, damped, zoom disabled) |
| Quantum, part 2 | `lattice`: 5 horizontal qubit wires with gate blocks (H, CNOT, Rz) made of points | Gates light up left to right, like a circuit running; the 4 quantum tiles appear one by one | Hovering a tile highlights one wire |
| Work | `field`, dimmed to 35% | Slow parallax drift; the canvas recedes so the cards can be read | Cards tilt in 3D using CSS transforms, not WebGL |
| Teaching | `constellation`: 1 bright node and about 40 smaller nodes | Lines draw out from the centre node to the others, one programme card at a time | none |
| Capabilities | `rings`: 4 tilted orbit rings, one per skill group | Rings rotate at different speeds | Hovering a skill group speeds up its ring |
| Contact | `point`: every particle collapses to one glowing `--heat` point | When the form is submitted, the point bursts outward and resettles: a success animation | none |

### UI motion (DOM, not WebGL)

- Smooth scrolling with **Lenis**, synced to GSAP's ticker.
- Headlines reveal line by line: each line slides up 100% from a masked wrapper, staggered 0.08s, 0.9s, `expo.out`. Use GSAP `SplitText` (free since GSAP 3.13) or a small custom splitter.
- Eyebrows and tags fade in with a 12px rise, staggered 0.04s.
- Number chips count up once when they enter the viewport.
- Custom cursor (desktop only): a 10px dot plus a 36px ring that lags behind. The ring grows over links and shows `View` over project cards.
- Page-load sequence, under 3s in total: black screen → particles assemble into the name → nav and hero text reveal → scroll cue pulses.

### Motion rules

- Default easing: `expo.out` for entrances, `power2.inOut` for scroll-scrubbed morphs.
- Animate only `transform` and `opacity` in the DOM. Never animate layout properties.
- Nothing loops in a way that pulls the eye while someone is reading. Ambient drift stays below 0.3 units/s.
- With `prefers-reduced-motion`, skip the morphs: show each section's final shape as a static render, turn off Lenis, and use simple fades.

## Tech stack, structure and deploy

The build is Vite + TypeScript + three.js + GSAP, with no UI framework, deployed to GitHub Pages by a GitHub Actions workflow. It replaces the current CDN Tailwind, anime.js, ECharts, Splide and Typed.js setup entirely.

| Layer | Choice | Why |
| --- | --- | --- |
| Build | Vite 6, TypeScript | Fast dev server, hashed assets, small static output |
| 3D | `three` (latest), `three/examples/jsm` postprocessing | Full control over the custom particle shader |
| Scroll and timeline | `gsap` + `ScrollTrigger` + `SplitText` | Scrubbed, pinned scroll scenes |
| Smooth scroll | `lenis` | Smooth, native-feeling scroll that ScrollTrigger can sync to |
| Styles | Plain CSS with custom properties (no Tailwind) | Small CSS, tokens in one file |
| Fonts | `@fontsource/space-grotesk`, `@fontsource/inter`, `@fontsource/jetbrains-mono` | Self-hosted, no render-blocking requests |
| Contact form | Formspree (free tier) or Web3Forms | GitHub Pages has no backend |
| Analytics | GoatCounter or Plausible (optional) | Privacy-friendly, no cookie banner |

**File structure**

```
/
├─ index.html
├─ about.html  projects.html  contact.html   ← redirect stubs to /#aillegent etc.
├─ public/
│  ├─ og-image.png  favicon.svg  CNAME (only if a custom domain is used)
│  └─ projects/<slug>/*.webp
├─ src/
│  ├─ main.ts                 ← boot: Lenis, GSAP, scene, sections
│  ├─ content/                ← all copy and project data as typed TS objects
│  │  ├─ site.ts  projects.ts  teaching.ts
│  ├─ scene/
│  │  ├─ Stage.ts             ← renderer, camera, resize, quality tier, render loop
│  │  ├─ Particles.ts         ← geometry + ShaderMaterial, morphTo(shape)
│  │  ├─ shapes/              ← name.ts field.ts network.ts bloch.ts lattice.ts constellation.ts rings.ts point.ts
│  │  ├─ shaders/particles.vert.glsl  particles.frag.glsl
│  │  └─ post.ts              ← bloom + grain pass
│  ├─ sections/               ← one file per section: DOM + ScrollTrigger wiring
│  ├─ ui/                     ← cursor.ts nav.ts reveal.ts overlay.ts form.ts
│  └─ styles/ tokens.css base.css components.css sections.css
├─ .github/workflows/deploy.yml
└─ vite.config.ts             ← base: '/'
```

All text and project data live in `src/content/`, so Rahul can update the site later by editing one file, without touching the scene code.

**Deploy to GitHub Pages**

1. Repo `rahulbhimani0708/rahulbhimani0708.github.io` is a user site, so `base` in `vite.config.ts` stays `'/'`.
2. Add `.github/workflows/deploy.yml` using `actions/checkout`, `actions/setup-node`, `npm ci && npm run build`, `actions/upload-pages-artifact` (path `dist`) and `actions/deploy-pages`.
3. In GitHub → Settings → Pages, set **Source: GitHub Actions** (it is currently serving straight from the branch).
4. Work on a `redesign` branch. Merge to `main` only once the checklist at the end passes. The old site stays live until then.
5. Before the merge, tag the current site as `v2024` so it can be restored.

## Performance, accessibility and SEO

The 3D has to earn its place, so the budget is strict: the page is usable in under 2.5s on a mid-range phone, and every word of content works with WebGL switched off.

**Performance budget**

| Metric | Target |
| --- | --- |
| JS shipped, gzipped (three + gsap + app) | ≤ 220 KB |
| Largest Contentful Paint (mobile, 4G) | ≤ 2.5 s |
| Cumulative Layout Shift | ≤ 0.05 |
| Frame rate, desktop with integrated GPU | 60 fps steady |
| Frame rate, mid-range Android | ≥ 45 fps |
| Lighthouse Performance / Accessibility / SEO | ≥ 90 / ≥ 95 / 100 |

**Quality tiers** (chosen once at boot from `navigator.hardwareConcurrency`, screen size and a 1-second fps probe)

| Tier | Particles | Pixel ratio | Bloom | Pointer effects |
| --- | --- | --- | --- | --- |
| High (desktop) | 12,000 | min(devicePixelRatio, 2) | On | On |
| Medium (laptop / tablet) | 6,000 | 1.5 | On, half resolution | On |
| Low (phone) | 2,500 | 1 | Off | Off; slow auto-rotation instead |
| Fallback (no WebGL / reduced motion) | none | none | none | Static gradient + a pre-rendered `hero.webp` |

Also:

- Pause the render loop when the tab is hidden or the canvas is off screen.
- Load three.js after the hero text has painted, using a dynamic `import()`. The hero must be readable before WebGL starts.
- Build all shapes once in a Web Worker so the main thread is not blocked.

**Accessibility**

- The canvas is decorative: `aria-hidden="true"`. All meaning lives in real HTML text.
- Text contrast is at least 4.5:1 against the darkest point the bloom can reach behind it. Put a 40% `--bg` scrim behind text blocks where needed.
- Every interaction works by keyboard. Focus rings use 2px `--signal`. Esc closes the project overlay.
- Respect `prefers-reduced-motion` (see Motion rules). Add a visible "Reduce motion" toggle in the footer as well.
- The custom cursor is hidden on touch devices and for keyboard users.

**SEO and sharing**

- `<title>`: Rahul Bhimani — Head of AI at Aillegent · Quantum AI Engineer · AI Instructor.
- Meta description of about 150 characters drawn from the hero sub-line.
- Open Graph and Twitter card using a 1200×630 `og-image.png`: the particle name render plus the title.
- JSON-LD `Person` schema with `jobTitle`, `worksFor` (Aillegent), and `sameAs` (LinkedIn `https://www.linkedin.com/in/rahul-bhimani-926828284/`, GitHub `https://github.com/rahulbhimani0708`, Kaggle `https://kaggle.com/rahulbhimani`).
- `sitemap.xml` and `robots.txt` in `public/`.

## Build plan for Claude Code

Build in six phases on a `redesign` branch, one Claude Code session (or prompt) per phase. Each phase ends with a working page you can open with `npm run dev`. This document lives in the repo as `docs/DESIGN.md` so every session can read it.

**Prompt 0: kickoff (paste once)**

```
Read docs/DESIGN.md fully. We are rebuilding rahulbhimani0708.github.io from scratch per that spec.
Create branch `redesign`. Tag the current main as `v2024`.
Remove the old Tailwind/anime/ECharts/Splide/Typed setup and /resources stock images.
Follow the spec exactly; do not invent stats, links or claims — leave TODO comments where data is missing.
```

**Phases**

1. **Scaffold.** Prompt: "Phase 1: set up Vite + TypeScript, the file structure from Tech stack, design tokens, fonts, base CSS, nav, footer and the seven empty sections with anchors. Add the GitHub Actions deploy workflow and the three redirect stubs."
2. **Content.** Prompt: "Phase 2: put all copy from Positioning and content into src/content/*.ts and render every section in HTML/CSS with no 3D yet. It must look finished with a plain dark background. Build the project overlay and the contact form (Formspree endpoint as an env var)."
3. **Particle engine.** Prompt: "Phase 3: build Stage.ts, Particles.ts and the morph shader exactly as in How the morph works. Implement shapes name, field and network. Wire the hero load sequence and pointer repulsion. Add the quality tiers and the visibility pause."
4. **Scroll choreography.** Prompt: "Phase 4: add Lenis + GSAP ScrollTrigger. Implement the remaining shapes (bloch, lattice, constellation, rings, point) and wire every row of the Scene by scene table, including pinned sections, Bloch orbit controls and the contact burst."
5. **UI motion and polish.** Prompt: "Phase 5: add line-by-line headline reveals, the custom cursor, magnetic buttons, card tilt, the progress line and active nav. Add bloom + grain post-processing on the high tier."
6. **Hardening.** Prompt: "Phase 6: reduced-motion and no-WebGL fallbacks, keyboard and focus pass, SEO meta, JSON-LD, OG image, sitemap. Run Lighthouse and fix anything under target. Then report the bundle size and fps for each tier."

**Acceptance checklist** (all ticked before merging to `main`)

- [ ] Hero names all three roles above the fold on a 1366×768 screen and on a 390px phone
- [ ] Particle name assembles in under 3s; scroll morphs are smooth through all 7 sections
- [ ] No link or button points to `#` or a dead URL
- [ ] No stat or claim on the page that Rahul hasn't confirmed
- [ ] Contact form delivers a test message to Rahul's inbox
- [ ] Site is fully readable with JavaScript off and with reduced motion on
- [ ] Lighthouse ≥ 90 / 95 / 100 on mobile; JS ≤ 220 KB gzipped
- [ ] Old `/about.html`, `/projects.html`, `/contact.html` redirect correctly
- [ ] Pages source set to GitHub Actions; deploy workflow green

## Open items for Rahul

The build can start without these; each appears as a TODO in `src/content/` until answered.

1. **SkillSync.ai:** keep it (your LinkedIn still lists it as founder), or drop it in favour of Aillegent?
2. **Experience timeline:** a compact "Path" strip (freelance AI 2020–24, NexGen EduTech, CTO role, Aillegent), or leave the history to LinkedIn?
3. **Stats:** which numbers can go on the site (years in AI, students trained, projects shipped, IBM jobs run)? The current 5+ / 15+ / 1000+ / 10+ are removed until confirmed.
4. **Links:** real URLs for 09AZ, a PQVault demo, and any public GitHub repos for the Work cards.
5. **Testimonials:** 2–3 client quotes with name and company for the Aillegent section.
6. **Contact email:** keep the Gmail address, or use your Zoho business address?
7. **Photo:** add a portrait to the hero or contact section, or keep the site fully abstract?
8. **Custom domain:** keep `rahulbhimani0708.github.io`, or point a domain at it?
