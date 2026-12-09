import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { scrollToTarget } from '../motion/smooth';
import { SPLIT_QUERY, measureLayout } from '../scene/layout';
import { SEGMENTS, sceneState as S } from '../scene/state';

gsap.registerPlugin(ScrollTrigger);
if (import.meta.env.DEV) Object.assign(window, { __ST: ScrollTrigger });

type Scrub = { tween: gsap.core.Tween; push: () => void };

/**
 * Scroll choreography for the scene (docs/DESIGN.md › Scene by scene). Writes only to sceneState, so it
 * runs before the three.js chunk has loaded. Returns a teardown for reduced-motion toggles.
 *
 * Desktop (SPLIT_QUERY): Aillegent, Quantum and Teaching become two-column sections that fit the
 * viewport and pin from the top (below the nav). Text stays in the left column with the cards as a deck
 * that steps one card at a time; the shape sits in the empty right column.
 * Smaller screens: nothing pins; cards stay in normal flow and the shape sits in the top band.
 */
export function initChoreography(): () => void {
  const $ = (sel: string) => document.querySelector<HTMLElement>(sel);
  const aillegent = $('#aillegent');
  const quantum = $('#quantum');
  const work = $('#work');
  const teaching = $('#teaching');
  const stack = $('#stack');
  const contact = $('#contact');
  if (!aillegent || !quantum || !work || !teaching || !stack || !contact) return () => {};

  const offs: (() => void)[] = [];
  /** Things to re-sync after every ScrollTrigger refresh (scrub values, deck steps). */
  let syncs: (() => void)[] = [];

  /** Scrub a 0..1 value between two scroll positions (scrub: 1). */
  const scrub = (
    list: Scrub[],
    set: (v: number) => void,
    trigger: HTMLElement,
    start: string | (() => number),
    end: string | (() => number),
    ease = 'power2.inOut',
  ) => {
    const o = { v: 0 };
    const tween = gsap.to(o, {
      v: 1,
      ease,
      onUpdate: () => set(o.v),
      scrollTrigger: { trigger, start, end, scrub: 1, invalidateOnRefresh: true },
    });
    list.push({ tween, push: () => set(o.v) });
  };
  const seg = (i: number) => (v: number) => {
    S.seg[i] = v;
  };
  const at = (st: ScrollTrigger, f: number) => () => st.start + (st.end - st.start) * f;

  const mm = gsap.matchMedia();
  mm.add({ split: SPLIT_QUERY, stack: `not all and ${SPLIT_QUERY}` }, (ctx) => {
    const split = Boolean(ctx.conditions?.split);
    const scrubs: Scrub[] = [];
    const local: (() => void)[] = [];
    const steps: (() => void)[] = [];

    // 01 Hero → 02 Aillegent → 03 Quantum … the morphs between sections are the same in both modes,
    // except that on desktop they finish as the section reaches the top (where it pins).
    const arrive = split ? 'top 10%' : 'top 45%';
    scrub(scrubs, seg(0), aillegent, 'top 85%', arrive);
    scrub(scrubs, seg(1), quantum, 'top 85%', arrive);
    scrub(scrubs, seg(3), work, 'top 85%', 'top 35%');
    scrub(scrubs, seg(4), teaching, 'top 85%', arrive);
    scrub(scrubs, seg(5), stack, 'top 85%', 'top 30%');
    scrub(scrubs, seg(6), contact, 'top 85%', 'top 25%');

    if (split) {
      const sections = [aillegent, quantum, teaching];
      sections.forEach((el) => el.classList.add('is-scene-split'));
      local.push(() => sections.forEach((el) => el.classList.remove('is-scene-split')));

      /** Pin from the top for `extra` viewport heights; the split layout fits one screen. */
      const pin = (el: HTMLElement, extra: number, onProgress: (p: number) => void): ScrollTrigger => {
        const st = ScrollTrigger.create({
          trigger: el,
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          refreshPriority: 1, // pins refresh first so dependent triggers see final positions
          invalidateOnRefresh: true,
          start: 'top top',
          end: () => `+=${Math.round(window.innerHeight * extra)}`,
          onUpdate: (self) => onProgress(self.progress),
        });
        steps.push(() => onProgress(st.progress));
        return st;
      };

      // 02 Aillegent (~190vh): one card at a time; each card lights its network layer.
      const ailDeck = deck(aillegent, '[data-layer]', local);
      const ailPin = pin(aillegent, 0.9, (p) => {
        S.ailP = p;
        ailDeck.show(Math.min(2, Math.floor(p * 3)));
      });
      ailDeck.onFocus((i) => scrollToTarget(at(ailPin, (i + 0.5) / 3)()));

      // 03 Quantum (~250vh): part 1 Bloch sphere (state vector rotates), part 2 the 5-qubit lattice with
      // gates firing left → right; the tiles appear one by one and each highlights its wire.
      const qDeck = deck(quantum, '[data-wire]', local);
      const qStep = (p: number) => (p < 0.5 ? 0 : 1 + Math.min(2, Math.floor(((p - 0.5) / 0.5) * 3)));
      const qPin = pin(quantum, 1.5, (p) => {
        S.blochP = Math.min(1, p / 0.35);
        S.gateP = Math.max(0, Math.min(1, (p - 0.5) / 0.5));
        const i = qStep(p);
        qDeck.show(i);
        S.stepWire = p >= 0.45 ? i : -1;
      });
      scrub(scrubs, seg(2), quantum, at(qPin, 0.35), at(qPin, 0.5));
      qDeck.onFocus((i) => scrollToTarget(at(qPin, i === 0 ? 0.2 : 0.5 + ((i - 0.5) / 3) * 0.5)()));

      // 05 Teaching (~200vh): lines draw out from the centre node, one programme card at a time.
      const tDeck = deck(teaching, '[data-node]', local);
      const tPin = pin(teaching, 1, (p) => {
        S.teachP = p;
        tDeck.show(Math.min(3, Math.floor(p * 4)));
      });
      tDeck.onFocus((i) => scrollToTarget(at(tPin, (i + 0.5) / 4)()));
    } else {
      // No pins. Each scene section gets a reserved stage above its heading (sections.css); the shape
      // tracks that area as it scrolls, so it sits above the text instead of behind it.
      const stageSecs = { aillegent, quantum, teaching };
      Object.values(stageSecs).forEach((el) => el.classList.add('is-scene-stage'));
      const rects = {
        aillegent: { x: 0, y: 0, w: 1, h: 1 },
        quantum: { x: 0, y: 0, w: 1, h: 1 },
        teaching: { x: 0, y: 0, w: 1, h: 1 },
      };
      const heads = {
        aillegent: aillegent.querySelector<HTMLElement>('.section__head'),
        quantum: quantum.querySelector<HTMLElement>('.section__head'),
        teaching: teaching.querySelector<HTMLElement>('.section__head'),
      };
      const track = (): void => {
        const W = window.innerWidth;
        for (const k of ['aillegent', 'quantum', 'teaching'] as const) {
          const top = stageSecs[k].getBoundingClientRect().top;
          const headTop = heads[k]?.getBoundingClientRect().top ?? top + 300;
          const r = rects[k];
          r.x = 16;
          r.w = W - 32;
          r.y = top + 24;
          r.h = Math.max(120, headTop - top - 56);
        }
      };
      track();
      S.stage = rects;
      gsap.ticker.add(track);
      local.push(() => {
        gsap.ticker.remove(track);
        S.stage = null;
        Object.values(stageSecs).forEach((el) => el.classList.remove('is-scene-stage'));
      });

      // Values run while each stage is on screen.
      scrub(scrubs, (v) => (S.ailP = v), aillegent, 'top 80%', 'top 5%', 'none');
      scrub(scrubs, (v) => (S.blochP = v), quantum, 'top 90%', 'top 45%', 'none');
      scrub(scrubs, seg(2), quantum, 'top 45%', 'top 20%');
      scrub(scrubs, (v) => (S.gateP = v), quantum, 'top 22%', 'top -15%', 'none');
      scrub(scrubs, (v) => (S.teachP = v), teaching, 'top 80%', 'top 0%', 'none');
      // The quantum tiles appear one by one as they scroll in.
      quantum.querySelectorAll<HTMLElement>('[data-wire]').forEach((tile) => {
        gsap.from(tile, { opacity: 0, y: 24, duration: 0.8, ease: 'expo.out', scrollTrigger: { trigger: tile, start: 'top 90%', once: true } });
      });
      lit(aillegent.querySelectorAll<HTMLElement>('[data-layer]'), () => S.ailP, [0.02, 0.34, 0.67], local);
      lit(quantum.querySelectorAll<HTMLElement>('[data-wire]'), () => S.gateP, [0.02, 0.27, 0.52, 0.77], local);
      lit(teaching.querySelectorAll<HTMLElement>('[data-node]'), () => S.teachP, [0.01, 0.25, 0.5, 0.75], local);
    }

    syncs = [
      ...steps,
      () =>
        scrubs.forEach(({ tween, push }) => {
          if (tween.scrollTrigger) tween.progress(tween.scrollTrigger.progress);
          push();
        }),
    ];

    return () => {
      local.forEach((fn) => fn());
      syncs = [];
      S.ailP = S.blochP = S.gateP = S.teachP = 0;
      S.stepWire = -1;
      for (let i = 0; i < SEGMENTS; i++) S.seg[i] = 0;
    };
  });
  offs.push(() => mm.revert());

  // --- Hover hooks (pointer and keyboard focus) ---
  const hover = (sel: string, attr: string, target: number[]) => {
    document.querySelectorAll<HTMLElement>(sel).forEach((el) => {
      const i = Number(el.getAttribute(attr));
      if (!(i >= 0 && i < target.length)) return;
      const onIn = () => (target[i] = 1);
      const onOut = () => (target[i] = 0);
      el.addEventListener('pointerenter', onIn);
      el.addEventListener('pointerleave', onOut);
      el.addEventListener('focusin', onIn);
      el.addEventListener('focusout', onOut);
      offs.push(() => {
        el.removeEventListener('pointerenter', onIn);
        el.removeEventListener('pointerleave', onOut);
        el.removeEventListener('focusin', onIn);
        el.removeEventListener('focusout', onOut);
        target[i] = 0;
      });
    });
  };
  hover('[data-layer]', 'data-layer', S.hoverLayer);
  hover('[data-wire]', 'data-wire', S.hoverWire);
  hover('[data-node]', 'data-node', S.hoverNode);
  hover('[data-ring]', 'data-ring', S.hoverRing);

  offs.push(initBlochDrag(quantum));
  offs.push(trackContactAnchor(contact));

  // --- Contact success: the point bursts outward and resettles ---
  const onSuccess = () => {
    gsap.killTweensOf(S, 'burst');
    gsap
      .timeline()
      .to(S, { burst: 1, duration: 0.7, ease: 'expo.out' })
      .to(S, { burst: 0, duration: 1.8, ease: 'power2.inOut' });
  };
  window.addEventListener('rb:formsuccess', onSuccess);
  offs.push(() => window.removeEventListener('rb:formsuccess', onSuccess));

  // Layout changes that don't fire a window resize (Work filter, late fonts, images) move every trigger.
  let lastH = document.documentElement.scrollHeight;
  let timer = 0;
  const ro = new ResizeObserver(() => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      const h = document.documentElement.scrollHeight;
      if (Math.abs(h - lastH) < 2) return;
      ScrollTrigger.refresh();
      lastH = document.documentElement.scrollHeight;
    }, 200);
  });
  ro.observe(document.querySelector('main') ?? document.body);
  offs.push(() => {
    ro.disconnect();
    clearTimeout(timer);
  });

  // After any refresh (first layout, load, resize, hash jump on reload, reduced motion switched off):
  // re-measure where shapes may sit, and jump straight to the current scroll position.
  // (ScrollTrigger updates scrub tweens with events suppressed on refresh, so push the values too.)
  const onRefresh = () => {
    S.layout = measureLayout();
    syncs.forEach((fn) => fn());
  };
  ScrollTrigger.addEventListener('refresh', onRefresh);
  offs.push(() => ScrollTrigger.removeEventListener('refresh', onRefresh));

  // Boot runs this after `load` (fonts, images and scroll restoration done), so one refresh suffices.
  // Only if it ever runs earlier does a single follow-up refresh wait for load + fonts.
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
  lastH = document.documentElement.scrollHeight;
  if (document.readyState !== 'complete' || document.fonts?.status === 'loading') {
    const settle = Promise.all([
      new Promise((r) => (document.readyState === 'complete' ? r(0) : window.addEventListener('load', r, { once: true }))),
      document.fonts?.ready.catch(() => {}),
    ]);
    let live = true;
    offs.push(() => (live = false));
    settle.then(() => requestAnimationFrame(() => live && ScrollTrigger.refresh()));
  }

  return () => {
    offs.forEach((fn) => fn());
    ScrollTrigger.refresh();
  };
}

/**
 * Card deck for a pinned split section: all cards share one grid cell (sections.css); the active one
 * is shown with gsap opacity/y (composes with the UI tilt, which only uses rotationX/Y).
 * Keyboard focus on a hidden card scrolls the pin to that card's step.
 */
function deck(section: HTMLElement, selector: string, local: (() => void)[]) {
  const cards = Array.from(section.querySelectorAll<HTMLElement>(selector));
  let active = 0;
  gsap.set(cards, { opacity: (i: number) => (i === 0 ? 1 : 0), y: (i: number) => (i === 0 ? 0 : 24) });
  cards.forEach((c, i) => c.classList.toggle('is-step-active', i === 0));
  section.setAttribute('data-deck-step', '0');
  let focusCb: ((i: number) => void) | null = null;
  const onFocus = (e: FocusEvent) => {
    const i = cards.findIndex((c) => c.contains(e.target as Node));
    if (i >= 0 && i !== active) focusCb?.(i);
  };
  section.addEventListener('focusin', onFocus);
  local.push(() => {
    section.removeEventListener('focusin', onFocus);
    cards.forEach((c) => c.classList.remove('is-step-active'));
    section.removeAttribute('data-deck-step');
    gsap.killTweensOf(cards, 'opacity,y');
    gsap.set(cards, { clearProps: 'opacity' });
    gsap.set(cards, { y: 0 });
  });
  return {
    show(i: number) {
      if (i === active || !cards[i]) return;
      const forward = i > active;
      const prev = cards[active];
      active = i;
      prev.classList.remove('is-step-active');
      cards[i].classList.add('is-step-active');
      section.setAttribute('data-deck-step', String(i));
      gsap.to(prev, { opacity: 0, y: forward ? -16 : 16, duration: 0.35, ease: 'power2.out', overwrite: 'auto' });
      gsap.fromTo(cards[i], { opacity: 0, y: forward ? 24 : -24 }, { opacity: 1, y: 0, duration: 0.7, ease: 'expo.out', overwrite: 'auto' });
    },
    onFocus(cb: (i: number) => void) {
      focusCb = cb;
    },
  };
}

/** Lit-state hint on cards that match the scene (attribute only; no layout or opacity). */
function lit(els: NodeListOf<HTMLElement>, value: () => number, thresholds: number[], local: (() => void)[]): void {
  const update = (): void => {
    const v = value();
    els.forEach((el, i) => el.toggleAttribute('data-scene-lit', v >= thresholds[i]));
  };
  gsap.ticker.add(update);
  local.push(() => {
    gsap.ticker.remove(update);
    els.forEach((el) => el.removeAttribute('data-scene-lit'));
  });
}

/**
 * Keeps the contact point clear of text: beside the form under the direct links on desktop, in the
 * right margin of the gap between the links and the form on small screens. Fades under the nav and
 * near the footer. Measures only while the contact scene is on screen.
 */
function trackContactAnchor(contact: HTMLElement): () => void {
  const intro = contact.querySelector<HTMLElement>('.contact__intro');
  const form = contact.querySelector<HTMLElement>('.form');
  const footer = document.querySelector<HTMLElement>('.footer');
  if (!intro || !form) return () => {};
  const smooth = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  let nav = 64;
  const measureNav = () => {
    nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 64;
  };
  measureNav();
  window.addEventListener('resize', measureNav);
  const update = (): void => {
    if (S.seg[5] < 0.01) return;
    const ir = intro.getBoundingClientRect();
    const fr = form.getBoundingClientRect();
    const W = window.innerWidth;
    let x: number;
    let y: number;
    if (fr.left >= ir.right - 1) {
      x = ir.left + Math.min(140, ir.width / 3);
      y = Math.min(ir.bottom + 110, fr.bottom - 40);
    } else {
      x = W - 48;
      y = (ir.bottom + fr.top) / 2;
    }
    const footTop = footer ? footer.getBoundingClientRect().top : Infinity;
    S.anchor.x = x;
    S.anchor.y = y;
    S.anchor.alpha = smooth(nav, nav + 60, y) * (1 - smooth(footTop - 140, footTop - 40, y));
  };
  gsap.ticker.add(update);
  return () => {
    gsap.ticker.remove(update);
    window.removeEventListener('resize', measureNav);
  };
}

/**
 * Drag to orbit the Bloch sphere (damped, no zoom), on empty parts of the Quantum section.
 * A custom handler rather than OrbitControls: it never blocks wheel or vertical touch scrolling
 * (touch-action: pan-y), and never starts on cards, links or buttons.
 */
function initBlochDrag(section: HTMLElement): () => void {
  let active = false;
  let lastX = 0;
  let lastY = 0;
  let id = -1;

  const enabled = () => S.blochWeight > 0.5;
  const sync = (): void => {
    section.toggleAttribute('data-scene-drag', enabled());
  };
  gsap.ticker.add(sync);

  const down = (e: PointerEvent) => {
    if (!enabled() || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('a, button, input, select, textarea, .card, [data-no-drag]')) return;
    active = true;
    id = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
    section.classList.add('is-dragging');
  };
  const move = (e: PointerEvent) => {
    if (!active || e.pointerId !== id) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    S.orbit.vYaw += dx * 0.0006;
    // Vertical drags only orbit with a mouse/pen; on touch they scroll the page.
    if (e.pointerType !== 'touch') S.orbit.vPitch += dy * 0.0006;
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    active = false;
    id = -1;
    section.classList.remove('is-dragging');
  };
  section.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move, { passive: true });
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);

  return () => {
    gsap.ticker.remove(sync);
    section.removeAttribute('data-scene-drag');
    section.classList.remove('is-dragging');
    section.removeEventListener('pointerdown', down);
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
  };
}
