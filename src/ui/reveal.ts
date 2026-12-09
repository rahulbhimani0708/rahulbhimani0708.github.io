/**
 * Below-the-fold entrance motion (DOM only):
 * - section titles (.section__title) reveal line by line from masked wrappers
 * - eyebrows and tags fade in with a 12px rise
 * - stat numbers (.stat__num) count up once
 *
 * The hero is NOT handled here: its entrance is transform-only CSS (motion.css) that starts at
 * parse time, so LCP never waits for JavaScript.
 *
 * Setup runs after `load`, when the main thread is idle. Hidden start states are applied only to
 * elements that are still below the viewport at that moment, right before their trigger is made,
 * so nothing already on screen is ever hidden and nothing can get stuck invisible.
 * No-JS: nothing runs. Reduced motion: nothing runs; switching it on mid-visit reveals everything.
 */
import { EASE, gsap, ScrollTrigger, SplitText, whenIdle } from './motionEnv';
import { prefersReducedMotion } from './prefs';

const splits = new Map<SplitText, gsap.core.Tween | null>();
const tweens: gsap.core.Animation[] = [];
const triggers: ScrollTrigger[] = [];
const touched: Element[] = [];
const restores: Array<() => void> = [];
let active = false;

const LINE = { duration: 0.9, stagger: 0.08, ease: EASE } as const;
const RISE = { duration: 0.7, stagger: 0.04, ease: EASE } as const;

/** Keeps only elements whose top is below the viewport (reads only; no writes in between). */
function belowFold<T extends Element>(els: T[]): T[] {
  const vh = window.innerHeight;
  const tops = els.map((el) => el.getBoundingClientRect().top);
  return els.filter((_, i) => tops[i] > vh);
}

/** Splits a heading into masked lines that slide up 100% on enter. Re-splits on resize and font load. */
function splitHeadline(el: HTMLElement): void {
  SplitText.create(el, {
    type: 'lines',
    mask: 'lines',
    linesClass: 'split-line',
    autoSplit: true,
    aria: 'auto', // full text as aria-label on the heading, lines aria-hidden
    onSplit(self: SplitText) {
      const tween = gsap.from(self.lines, {
        yPercent: 100,
        ...LINE,
        scrollTrigger: { trigger: el, start: 'clamp(top 88%)', once: true },
      });
      splits.set(self, tween); // onSplit runs again on every re-split
      return tween;
    },
  });
}

function eyebrowsAndTags(els: HTMLElement[]): void {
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
function countUps(nums: HTMLElement[]): void {
  nums.forEach((el) => {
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

function setup(): void {
  if (prefersReducedMotion()) return;
  active = true;
  try {
    // All layout reads first (one forced layout), then the writes.
    const notIn = (el: Element) => !el.closest('.overlay');
    const titles = belowFold(Array.from(document.querySelectorAll<HTMLElement>('.section__title')).filter(notIn));
    const small = belowFold(
      Array.from(document.querySelectorAll<HTMLElement>('.eyebrow, .tag')).filter((el) => notIn(el) && !el.closest('.hero')),
    );
    const nums = belowFold(Array.from(document.querySelectorAll<HTMLElement>('.stat__num')));

    eyebrowsAndTags(small);
    countUps(nums);
    titles.forEach(splitHeadline); // SplitText measures lines itself; keep it last
  } catch (err) {
    revealAll();
    console.error('[reveal]', err);
  }
}

export function initReveal(): void {
  whenIdle(setup);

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
