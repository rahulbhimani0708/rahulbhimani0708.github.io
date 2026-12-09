import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SEGMENTS, sceneState as S } from '../scene/state';

gsap.registerPlugin(ScrollTrigger);
if (import.meta.env.DEV) Object.assign(window, { __ST: ScrollTrigger });

/**
 * Scroll choreography for the scene (docs/DESIGN.md › Scene by scene).
 * Pins Aillegent (~150vh), Quantum (~200vh) and Teaching (~120vh), scrubs every morph with scrub: 1
 * and power2.inOut, and wires the DOM hover hooks to the scene. Writes only to sceneState, so it runs
 * before the three.js chunk has loaded. Returns a teardown for reduced-motion toggles.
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

  const triggers: ScrollTrigger[] = [];
  const scrubs: { tween: gsap.core.Tween; push: () => void }[] = [];
  const offs: (() => void)[] = [];
  const vh = () => window.innerHeight;

  /**
   * Pin a section for `extra` × viewport height. Sections taller than the viewport pin once their
   * bottom reaches the bottom of the screen, so no content is ever held off screen.
   */
  const pin = (el: HTMLElement, extra: number): ScrollTrigger => {
    const st = ScrollTrigger.create({
      trigger: el,
      pin: true,
      pinSpacing: true,
      anticipatePin: 1,
      // Pins refresh first so the triggers that depend on their spacing see final positions.
      refreshPriority: 1,
      invalidateOnRefresh: true,
      start: () => (el.offsetHeight > vh() ? 'bottom bottom' : 'top top'),
      end: () => `+=${Math.round(vh() * extra)}`,
    });
    el.classList.add('is-scene-pinned');
    offs.push(() => el.classList.remove('is-scene-pinned'));
    triggers.push(st);
    return st;
  };

  /** Scrub a 0..1 value between two scroll positions (numbers or ScrollTrigger strings). */
  const scrub = (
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
    if (tween.scrollTrigger) triggers.push(tween.scrollTrigger);
    scrubs.push({ tween, push: () => set(o.v) });
    offs.push(() => {
      tween.kill();
      set(0);
    });
  };
  const seg = (i: number) => (v: number) => {
    S.seg[i] = v;
  };
  const at = (st: ScrollTrigger, f: number) => () => st.start + (st.end - st.start) * f;

  // 01 Hero → 02 Aillegent: field → network. Layers light up as the cards scroll in.
  scrub(seg(0), aillegent, 'top 85%', 'top 25%');
  const ailPin = pin(aillegent, 0.5);
  scrub((v) => (S.ailP = v), aillegent, 'top 45%', () => ailPin.end, 'none');

  // 03 Quantum: network → Bloch sphere; pinned ~200vh. Part 1 rotates the state vector,
  // part 2 morphs to the 5-qubit lattice and fires the gates left to right.
  scrub(seg(1), quantum, 'top 85%', 'top 25%');
  const qPin = pin(quantum, 1);
  scrub((v) => (S.blochP = v), quantum, 'top 60%', at(qPin, 0.45), 'none');
  scrub(seg(2), quantum, at(qPin, 0.45), at(qPin, 0.62));
  scrub((v) => (S.gateP = v), quantum, at(qPin, 0.6), () => qPin.end, 'none');

  // 04 Work: lattice → field, dimmed to 35% and receding so the cards read.
  scrub(seg(3), work, 'top 85%', 'top 35%');

  // 05 Teaching: constellation; lines draw out one programme card at a time. Pinned ~120vh.
  scrub(seg(4), teaching, 'top 85%', 'top 30%');
  const tPin = pin(teaching, 0.2);
  scrub((v) => (S.teachP = v), teaching, 'top 45%', () => tPin.end, 'none');

  // 06 Capabilities: rings. 07 Contact: everything gathers into one point.
  scrub(seg(5), stack, 'top 85%', 'top 30%');
  scrub(seg(6), contact, 'top 85%', 'top 25%');

  // --- Lit-state hints on the cards that match the scene (attribute only; no layout or opacity) ---
  const lit = (els: NodeListOf<HTMLElement>, value: () => number, thresholds: number[]) => {
    const update = () => els.forEach((el, i) => el.toggleAttribute('data-scene-lit', value() >= thresholds[i]));
    gsap.ticker.add(update);
    offs.push(() => {
      gsap.ticker.remove(update);
      els.forEach((el) => el.removeAttribute('data-scene-lit'));
    });
  };
  lit(aillegent.querySelectorAll<HTMLElement>('[data-layer]'), () => S.ailP, [0.28, 0.53, 0.78]);
  lit(quantum.querySelectorAll<HTMLElement>('[data-wire]'), () => S.gateP, [0.02, 0.27, 0.52, 0.77]);
  lit(teaching.querySelectorAll<HTMLElement>('[data-node]'), () => S.teachP, [0.01, 0.25, 0.5, 0.75]);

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

  // After any refresh (first layout, load, resize, hash jump on reload, reduced motion switched off),
  // jump straight to the current scroll position instead of scrubbing up from 0.
  // (ScrollTrigger updates scrub tweens with events suppressed on refresh, so push the value too.)
  const snap = () =>
    scrubs.forEach(({ tween, push }) => {
      if (tween.scrollTrigger) tween.progress(tween.scrollTrigger.progress);
      push();
    });
  ScrollTrigger.addEventListener('refresh', snap);
  offs.push(() => ScrollTrigger.removeEventListener('refresh', snap));

  ScrollTrigger.sort();
  ScrollTrigger.refresh();
  lastH = document.documentElement.scrollHeight;
  // Browsers restore the scroll position / jump to #hash after our first refresh.
  const onLoad = () => requestAnimationFrame(() => ScrollTrigger.refresh());
  if (document.readyState === 'complete') onLoad();
  else window.addEventListener('load', onLoad, { once: true });
  document.fonts?.ready.then(() => ScrollTrigger.refresh()).catch(() => {});

  return () => {
    offs.forEach((fn) => fn());
    triggers.forEach((t) => t.kill(true));
    for (let i = 0; i < SEGMENTS; i++) S.seg[i] = 0;
    ScrollTrigger.refresh();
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
