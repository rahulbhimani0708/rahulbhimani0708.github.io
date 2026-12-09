/**
 * Entrance motion (DOM only):
 * - page load: nav + hero text reveal right away (never waits for WebGL, so LCP is not held back)
 * - headlines (.hero__headline, .section__title) reveal line by line from masked wrappers
 * - eyebrows and tags fade in with a 12px rise
 * - stat numbers (.stat__num) count up once
 *
 * No-JS: nothing here runs and every element keeps its natural, visible state.
 * The hero is held at opacity 0 by motion.css only while `html.js:not(.ui-ready)` and only with
 * full motion; a CSS failsafe shows it after 2s if this script never runs. Reduced motion: no
 * hidden states at all; switching reduced motion on mid-visit reveals everything immediately.
 */
import { EASE, gsap, ScrollTrigger, SplitText } from './motionEnv';
import { prefersReducedMotion } from './prefs';

const html = document.documentElement;
const READY = 'ui-ready';

const splits = new Map<SplitText, gsap.core.Tween | null>();
const tweens: gsap.core.Animation[] = [];
const triggers: ScrollTrigger[] = [];
const touched: Element[] = [];
const restores: Array<() => void> = [];
let active = false;

const LINE = { duration: 0.9, stagger: 0.08, ease: EASE } as const;
const RISE = { duration: 0.7, stagger: 0.04, ease: EASE } as const;

/** Splits a heading into masked lines that slide up 100%. Re-splits on resize and font load. */
function splitHeadline(el: HTMLElement, opts: { delay?: number; onScroll?: boolean }): void {
  SplitText.create(el, {
    type: 'lines',
    mask: 'lines',
    linesClass: 'split-line',
    autoSplit: true,
    aria: 'auto',
    onSplit(self: SplitText) {
      const tween = gsap.from(self.lines, {
        yPercent: 100,
        ...LINE,
        delay: opts.delay ?? 0,
        ...(opts.onScroll ? { scrollTrigger: { trigger: el, start: 'clamp(top 88%)', once: true } } : {}),
      });
      splits.set(self, tween); // onSplit runs again on every re-split
      return tween;
    },
  });
}

function heroSequence(): void {
  const nav = document.querySelector<HTMLElement>('.nav');
  const hero = document.querySelector<HTMLElement>('.hero');
  const cue = document.querySelector<HTMLElement>('.scroll-cue');

  const tl = gsap.timeline({ defaults: { ease: EASE }, delay: 0.05 });
  tweens.push(tl);

  // Opacity only on the nav: a transform there would trap the fixed mobile menu.
  if (nav) {
    touched.push(nav);
    tl.from(nav, { opacity: 0, duration: 0.8, clearProps: 'opacity' }, 0);
  }

  if (hero) {
    let k = 0;
    for (const child of Array.from(hero.children) as HTMLElement[]) {
      if (child.classList.contains('hero__headline')) {
        splitHeadline(child, { delay: 0.17 });
        continue;
      }
      touched.push(child);
      const at = child.classList.contains('hero__eyebrow') ? 0 : 0.4 + 0.08 * k++;
      tl.from(child, { opacity: 0, y: 12, duration: 0.9, clearProps: 'opacity,transform' }, at);
    }
  }

  if (cue) {
    touched.push(cue);
    tl.from(cue, { opacity: 0, duration: 0.8, clearProps: 'opacity' }, 1);
  }
}

function headlines(): void {
  document.querySelectorAll<HTMLElement>('.section__title').forEach((el) => {
    if (!el.closest('.overlay')) splitHeadline(el, { onScroll: true });
  });
}

function eyebrowsAndTags(): void {
  const els = gsap.utils
    .toArray<HTMLElement>('.eyebrow, .tag')
    .filter((el) => !el.closest('.hero, .overlay'));
  if (!els.length) return;
  touched.push(...els);
  gsap.set(els, { opacity: 0, y: 12 });
  triggers.push(
    ...ScrollTrigger.batch(els, {
      start: 'clamp(top 92%)',
      once: true,
      onEnter: (batch) => {
        tweens.push(gsap.to(batch, { opacity: 1, y: 0, ...RISE, overwrite: true, clearProps: 'opacity,transform' }));
      },
    }),
  );
}

/** Counts "15+", "1,000", "$2.5M"-style values up from zero; screen readers get the final text only. */
function countUps(): void {
  document.querySelectorAll<HTMLElement>('.stat__num').forEach((el) => {
    const raw = (el.textContent ?? '').trim();
    const m = raw.match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
    if (!m) return;
    const [, prefix, num, suffix] = m;
    const target = parseFloat(num.replace(/,/g, ''));
    const decimals = (num.split('.')[1] ?? '').length;
    const fmt = (v: number) => {
      const s = v.toFixed(decimals);
      return num.includes(',') ? Number(s).toLocaleString('en-US', { minimumFractionDigits: decimals }) : s;
    };

    const sr = document.createElement('span');
    sr.className = 'visually-hidden';
    sr.textContent = raw;
    const vis = document.createElement('span');
    vis.setAttribute('aria-hidden', 'true');
    vis.textContent = prefix + fmt(0) + suffix;
    el.replaceChildren(sr, vis);
    restores.push(() => {
      el.textContent = raw;
    });

    const state = { v: 0 };
    tweens.push(
      gsap.to(state, {
        v: target,
        duration: 1.6,
        ease: EASE,
        scrollTrigger: { trigger: el, start: 'clamp(top 90%)', once: true },
        onUpdate: () => {
          vis.textContent = prefix + fmt(state.v) + suffix;
        },
      }),
    );
  });
}

/** Stops every entrance animation and leaves all content in its natural, visible state. */
function revealAll(): void {
  if (!active) return;
  active = false;
  splits.forEach((tween, split) => {
    tween?.kill();
    split.revert();
  });
  splits.clear();
  tweens.forEach((t) => t.kill());
  tweens.length = 0;
  triggers.forEach((t) => t.kill());
  triggers.length = 0;
  gsap.killTweensOf(touched);
  gsap.set(touched, { clearProps: 'opacity,transform,visibility' });
  touched.length = 0;
  restores.forEach((fn) => fn());
  restores.length = 0;
}

export function initReveal(): void {
  if (prefersReducedMotion()) {
    html.classList.add(READY);
    return;
  }

  active = true;
  try {
    heroSequence();
    headlines();
    eyebrowsAndTags();
    countUps();
  } catch (err) {
    revealAll();
    console.error('[reveal]', err);
  } finally {
    // Hidden start states are set; hand the hero over from the CSS gate to GSAP.
    html.classList.add(READY);
  }

  const onReduce = () => {
    if (prefersReducedMotion()) revealAll();
  };
  window.addEventListener('rb:motionchange', onReduce);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', onReduce);

  // The Work filter shows/hides cards; trigger positions must follow the new layout.
  document.addEventListener('click', (e) => {
    if (active && (e.target as HTMLElement).closest('[data-filter]')) {
      requestAnimationFrame(() => ScrollTrigger.refresh());
    }
  });
}
