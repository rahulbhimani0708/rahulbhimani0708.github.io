import { person } from '../content/site';
import { destroySmoothScroll, initSmoothScroll } from '../motion/smooth';
import { initChoreography } from '../sections/choreography';
import { prefersReducedMotion } from '../ui/prefs';
import { emitScene } from './events';
import type { ShapeData, ShapeName, ShapeRequest, ShapeResponse, ViewInfo } from './kinds';
import { buildNameMask } from './nameMask';
import type { Stage } from './Stage';
import { TIERS, guessTier, hasWebGL2, type TierName } from './tier';
import { computeView } from './view';

/**
 * Scene boot (small, in the main chunk). Decides live vs fallback, owns Lenis + the scroll choreography,
 * and loads three.js with a dynamic import() only after the hero text has painted.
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

  const apply = () => (prefersReducedMotion() ? goStatic() : goLive());
  window.addEventListener('rb:motionchange', apply);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', apply);
  apply();
}

function goLive(): void {
  initSmoothScroll();
  if (!webgl) {
    setFallback();
    return;
  }
  tier ??= guessTier();
  html.dataset.sceneTier = tier;
  root.classList.remove('is-fallback');
  teardownChoreography ??= initChoreography();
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
    afterPaint()
      .then(loadStage)
      .catch(fail)
      .finally(() => (loading = false));
  }
}

function goStatic(): void {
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

/** Resolves once the hero has painted and the main thread has a moment. */
function afterPaint(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if ('requestIdleCallback' in window) window.requestIdleCallback(() => resolve(), { timeout: 400 });
        else setTimeout(resolve, 60);
      }),
    );
  });
}

async function loadStage(): Promise<void> {
  const t = tier ?? 'medium';
  const count = TIERS[t].count;
  const w = root.clientWidth || window.innerWidth;
  const h = root.clientHeight || window.innerHeight;
  const view = computeView(w, h);

  const [{ Stage }, shapes] = await Promise.all([import('./Stage'), shapesFor(count, view)]);

  // Visitor may have switched to reduced motion while we were loading.
  stage = new Stage(root, canvas, {
    tier: t,
    count,
    shapes: shapes as Shapes,
    view,
    requestShapes: (v, only) => shapesFor(count, v, only),
    onTierChange: (next) => {
      tier = next;
      if (html.dataset.sceneTier !== 'fallback') html.dataset.sceneTier = next;
    },
  });
  root.classList.add('is-ready');
  if (import.meta.env.DEV) Object.assign(window, { __scene: { stage, state: (await import('./state')).sceneState } });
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
  const mask = needsName
    ? await buildNameMask(person.name.toUpperCase(), view.hw / view.hh < 0.9)
    : { pts: new Float32Array(0), aspect: 0.2 };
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
