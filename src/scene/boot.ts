import { person } from '../content/site';
import { destroySmoothScroll, initSmoothScroll } from '../motion/smooth';
import { prefersReducedMotion } from '../ui/prefs';
import { emitScene } from './events';
import type { NameMask, ShapeData, ShapeName, ShapeRequest, ShapeResponse, ViewInfo } from './kinds';
import { measureLayout, nameLines, type SceneLayout } from './layout';
import { buildNameMask } from './nameMask';
import type { Stage } from './Stage';
import { sceneState } from './state';
import { TIERS, guessTier, hasWebGL2, type TierName } from './tier';
import { computeView } from './view';

/**
 * Scene boot (small, in the main chunk). Decides live vs fallback and schedules the heavy parts so none of
 * them compete with first paint / LCP:
 * - Lenis + the scroll choreography (lazy chunk): idle after `load` (≤1s), or the first scroll intent.
 * - three.js + the Stage (lazy chunk): after `load` and an idle callback (≤2s), then warmed up over frames.
 *
 * Fallback (no WebGL2 or reduced motion): no canvas, a static CSS gradient, no pins, no Lenis.
 * The footer "Reduce motion" toggle and the OS setting switch between the two at any time.
 */

type Shapes = Record<ShapeName, ShapeData>;

const html = document.documentElement;
let root: HTMLElement;
let canvas: HTMLCanvasElement;
let stage: Stage | null = null;
let loading = false;
let webgl = hasWebGL2();
let tier: TierName | null = null;
let teardownChoreography: (() => void) | null = null;
/** Bumped whenever the live path is left, so a choreography import still in flight knows to bail. */
let liveToken = 0;
let choreoPending = false;
let nameAspect = 0.2;
/** Dev-only `?capture=og|hero`: a still of the assembled name for og-image.png / hero.webp. */
const CAPTURE_SIZES = { og: [1200, 630], hero: [1600, 900] } as const;
let capture: keyof typeof CAPTURE_SIZES | null = null;

export function initScene(): void {
  if (root) return;
  root = document.createElement('div');
  root.className = 'scene';
  root.setAttribute('aria-hidden', 'true');
  canvas = document.createElement('canvas');
  canvas.className = 'scene__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  root.append(canvas);
  document.body.prepend(root);

  if (import.meta.env.DEV) {
    const q = new URLSearchParams(location.search).get('capture');
    if (q === 'og' || q === 'hero') {
      startCapture(q);
      return;
    }
  }

  const apply = () => (prefersReducedMotion() ? goStatic() : goLive());
  window.addEventListener('rb:motionchange', apply);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', apply);
  apply();
}

function goLive(): void {
  scheduleScroll();
  if (!webgl) {
    setFallback();
    return;
  }
  tier ??= guessTier();
  html.dataset.sceneTier = tier;
  root.classList.remove('is-fallback');
  if (stage) {
    stage.setActive(true);
    if (!stage.started) {
      stage.start();
      stage.playIntro(true);
    }
    emitScene('ready');
    emitScene('assembled');
  } else if (!loading) {
    loading = true;
    afterLoad(2000)
      .then(loadStage)
      .catch(fail)
      .finally(() => (loading = false));
  }
}

function goStatic(): void {
  liveToken++;
  destroySmoothScroll();
  teardownChoreography?.();
  teardownChoreography = null;
  stage?.setActive(false);
  setFallback();
}

function setFallback(): void {
  html.dataset.sceneTier = 'fallback';
  root.classList.add('is-fallback');
  emitScene('fallback');
}

function fail(err: unknown): void {
  if (import.meta.env.DEV) console.warn('[scene] WebGL unavailable, using the static fallback.', err);
  webgl = false;
  stage?.dispose();
  stage = null;
  teardownChoreography?.();
  teardownChoreography = null;
  setFallback();
}

/**
 * Lenis + ScrollTriggers/pins (and their DOM measurement) start in idle time after `load`, or at the
 * first sign the visitor wants to scroll, whichever comes first. Native scrolling works until then.
 */
function scheduleScroll(): void {
  if (teardownChoreography || choreoPending) return;
  choreoPending = true;
  const token = liveToken;
  const intents = ['wheel', 'touchstart', 'scroll', 'keydown', 'pointerdown'] as const;
  let fired = false;
  const go = () => {
    if (fired) return;
    fired = true;
    intents.forEach((t) => window.removeEventListener(t, go));
    if (token !== liveToken) {
      choreoPending = false;
      return;
    }
    Promise.all([import('../sections/choreography'), initSmoothScroll()])
      .then(([{ initChoreography }]) => {
        // Without WebGL the page keeps Lenis but has no pins or scene choreography (static fallback).
        if (token !== liveToken || teardownChoreography || !webgl) return;
        teardownChoreography = initChoreography();
      })
      .catch((err) => {
        if (import.meta.env.DEV) console.warn('[scene] scroll choreography failed', err);
      })
      .finally(() => (choreoPending = false));
  };
  intents.forEach((t) => window.addEventListener(t, go, { passive: true, once: true }));
  afterLoad(1000).then(go);
}

const loaded = new Promise<void>((resolve) => {
  if (document.readyState === 'complete') resolve();
  else window.addEventListener('load', () => resolve(), { once: true });
});

/** Resolves after the window `load` event and then an idle callback (or `timeout` ms, whichever first). */
function afterLoad(timeout: number): Promise<void> {
  return loaded.then(
    () =>
      new Promise<void>((resolve) => {
        if ('requestIdleCallback' in window) window.requestIdleCallback(() => resolve(), { timeout });
        else setTimeout(resolve, 200);
      }),
  );
}

/** Gives the main thread back between heavy steps (one task each). */
export function yieldTask(): Promise<void> {
  const sched = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  if (sched?.yield) return sched.yield();
  return new Promise((resolve) => setTimeout(resolve, 0));
}

async function loadStage(): Promise<void> {
  const t = tier ?? 'medium';
  const count = TIERS[t].count;
  const w = root.clientWidth || window.innerWidth;
  const h = root.clientHeight || window.innerHeight;
  const view = computeView(w, h);
  sceneState.layout ??= measureLayout();

  const [{ Stage }, shapes] = await Promise.all([import('./Stage'), shapesFor(count, view)]);
  // Module evaluation of three, the Stage constructor and each warm-up step run as separate tasks.
  await yieldTask();

  stage = new Stage(root, canvas, {
    tier: t,
    count,
    shapes: shapes as Shapes,
    view,
    nameAspect,
    capture: Boolean(capture),
    requestShapes: async (v, only) => {
      const res = await shapesFor(count, v, only);
      if (stage) stage.director.nameAspect = nameAspect;
      return res;
    },
    onTierChange: (next) => {
      tier = next;
      if (html.dataset.sceneTier !== 'fallback') html.dataset.sceneTier = next;
    },
  });
  await stage.warmUp(yieldTask);
  root.classList.add('is-ready');
  if (import.meta.env.DEV) {
    const s = stage;
    Object.assign(window, { __scene: { stage, state: sceneState } });
    if (capture) {
      Object.assign(window, { __capture: (type?: string, quality?: number) => s.capture(type, quality) });
      return;
    }
  }
  // Visitor may have switched to reduced motion while we were loading.
  if (prefersReducedMotion() || html.dataset.sceneTier === 'fallback') {
    stage.setActive(false);
    return;
  }
  stage.start();
  emitScene('ready');
  stage.playIntro(window.scrollY > window.innerHeight * 0.3);
}

// --- Shape worker -----------------------------------------------------------

let worker: Worker | null | undefined;
let nextId = 1;
const pending = new Map<number, { resolve: (s: ShapeResponse['shapes']) => void; reject: (e: unknown) => void }>();

function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    worker = new Worker(new URL('./shapes.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<ShapeResponse>) => {
      pending.get(e.data.id)?.resolve(e.data.shapes);
      pending.delete(e.data.id);
    };
    worker.onerror = (e) => {
      worker?.terminate();
      worker = null;
      pending.forEach((p) => p.reject(e));
      pending.clear();
    };
  } catch {
    worker = null;
  }
  return worker;
}

/** Builds shapes once in a Web Worker; falls back to the main thread if workers are unavailable. */
async function shapesFor(count: number, view: ViewInfo, only?: ShapeName[]): Promise<ShapeResponse['shapes']> {
  const needsName = !only || only.includes('name');
  let mask: NameMask = { pts: new Float32Array(0), aspect: nameAspect };
  if (needsName) {
    const slot = (sceneState.layout ?? measureLayout()).name;
    mask = await buildNameMask(person.name.toUpperCase(), !capture && nameLines(slot) === 2);
    nameAspect = mask.aspect;
  }
  const req: Omit<ShapeRequest, 'id'> = { count, view, mask, only };
  const w = getWorker();
  if (w) {
    try {
      return await new Promise<ShapeResponse['shapes']>((resolve, reject) => {
        const id = nextId++;
        pending.set(id, { resolve, reject });
        w.postMessage({ ...req, id } satisfies ShapeRequest);
      });
    } catch {
      /* fall through to the main thread */
    }
  }
  const { buildShapes } = await import('./shapes');
  return buildShapes(req);
}

// --- Dev-only still capture --------------------------------------------------

/**
 * `?capture=og` (1200×630) or `?capture=hero` (1600×900): the canvas sits on top at exactly that size,
 * the name is rendered fully assembled with no drift, and `await window.__capture('image/webp')`
 * returns the frame as a data URL. Not part of production builds.
 */
function startCapture(kind: keyof typeof CAPTURE_SIZES): void {
  capture = kind;
  const [w, h] = CAPTURE_SIZES[kind];
  Object.assign(root.style, { position: 'fixed', left: '0', top: '0', width: `${w}px`, height: `${h}px`, zIndex: '2147483647' });
  const layout: SceneLayout = {
    width: w,
    height: h,
    split: false,
    name: { x: w * 0.08, y: h * 0.12, w: w * 0.84, h: h * 0.76 },
    content: { x: 0, y: 0, w, h },
  };
  sceneState.layout = layout;
  tier = 'high';
  html.dataset.sceneTier = 'high';
  loadStage().catch(fail);
}
