import { gsap } from 'gsap';
import { Color, LinearSRGBColorSpace, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { Director } from './director';
import { emitScene } from './events';
import { SHAPE_NAMES, type ShapeData, type ShapeName, type ViewInfo } from './kinds';
import { Particles, type Palette } from './Particles';
import type { Post } from './post';
import { TIERS, type TierName, type TierSpec } from './tier';
import { BASE_DIST, FOV, computeView } from './view';

export interface StageOptions {
  tier: TierName;
  count: number;
  shapes: Record<ShapeName, ShapeData>;
  view: ViewInfo;
  /** Name mask height / width (1 or 2 lines). */
  nameAspect: number;
  /** Rebuild some shapes for a new view (big aspect change); resolves with the new buffers. */
  requestShapes: (view: ViewInfo, only: ShapeName[]) => Promise<Partial<Record<ShapeName, ShapeData>>>;
  onTierChange: (tier: TierName) => void;
  /** Dev-only still capture (og-image / hero.webp): keeps the drawing buffer readable. */
  capture?: boolean;
}

/** Hex colour → raw (non-colour-managed) RGB, so particles match the CSS tokens exactly. */
function cssColor(name: string, fallback: string): Vector3 {
  const hex = (getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback).replace('#', '');
  const n = parseInt(hex.length === 3 ? hex.replace(/./g, '$&$&') : hex, 16);
  return new Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

const BASE_SIZE = 44;
const POINTER_RADIUS = 120;

interface Probe {
  on: boolean;
  warm: number;
  frames: number;
  start: number;
  windows: number;
  bad: number;
  worst: number;
}

/**
 * Renderer, camera, resize, quality tier and render loop.
 * The loop runs on gsap's ticker (shared with Lenis + ScrollTrigger) and pauses when the tab is hidden,
 * the canvas is off screen, a project overlay covers it, or reduced motion is switched on.
 */
export class Stage {
  readonly renderer: WebGLRenderer;
  readonly camera: PerspectiveCamera;
  readonly scene = new Scene();
  readonly particles: Particles;
  readonly director: Director;
  tier: TierSpec;
  started = false;

  private post: Post | null = null;
  private postReady: Promise<void> = Promise.resolve();
  private postToken = 0;
  private shapeAspect: number;
  private width = 1;
  private height = 1;
  private time = 0;
  private running = false;
  private flags = { active: true, docVisible: !document.hidden, onScreen: true, overlay: false, lost: false };
  private probe: Probe = { on: false, warm: 0, frames: 0, start: 0, windows: 0, bad: 0, worst: Infinity };
  private probed = false;
  private introTween: gsap.core.Tween | null = null;
  private resizeQueued = false;
  private disposed = false;
  private io: IntersectionObserver;
  private readonly cleanups: (() => void)[] = [];

  constructor(
    readonly container: HTMLElement,
    readonly canvas: HTMLCanvasElement,
    private readonly opts: StageOptions,
  ) {
    this.tier = TIERS[opts.tier];
    this.shapeAspect = opts.view.hw / opts.view.hh;

    this.renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: Boolean(opts.capture),
    });
    this.renderer.outputColorSpace = LinearSRGBColorSpace;
    // Production: no synchronous getProgramParameter/getShaderInfoLog after each link, which would block
    // the main thread until the GPU process finishes compiling (hundreds of ms on software GL).
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV;
    const bg = cssColor('--bg', '#05060a');
    this.renderer.setClearColor(new Color().setRGB(bg.x, bg.y, bg.z, LinearSRGBColorSpace), 1);

    this.camera = new PerspectiveCamera(FOV, 1, 0.1, 100);

    const palette: Palette = {
      signal: cssColor('--signal', '#5b8cff'),
      quantum: cssColor('--quantum', '#b26bff'),
      heat: cssColor('--heat', '#ff7a45'),
    };
    this.particles = new Particles(opts.count, opts.shapes, palette);
    this.scene.add(this.particles.points);
    this.director = new Director(this.particles, this.particles.points);
    this.director.nameAspect = opts.nameAspect;

    this.applyTier(this.tier, false);
    this.resize(true);

    // --- listeners ---
    const on = <K extends keyof WindowEventMap>(type: K, fn: (e: WindowEventMap[K]) => void, opt?: AddEventListenerOptions) => {
      window.addEventListener(type, fn, opt);
      this.cleanups.push(() => window.removeEventListener(type, fn, opt));
    };
    on('resize', () => this.queueResize());
    on(
      'pointermove',
      (e) => {
        if (e.pointerType === 'touch') return;
        this.particles.uniforms.uPointer.value.set(e.clientX, e.clientY);
      },
      { passive: true },
    );
    const away = () => this.particles.uniforms.uPointer.value.set(-1e4, -1e4);
    document.addEventListener('pointerleave', away);
    this.cleanups.push(() => document.removeEventListener('pointerleave', away));
    on('rb:overlay' as keyof WindowEventMap, (e) => {
      this.flags.overlay = Boolean((e as CustomEvent<{ open?: boolean }>).detail?.open);
      this.sync();
    });
    const vis = () => {
      this.flags.docVisible = !document.hidden;
      this.sync();
    };
    document.addEventListener('visibilitychange', vis);
    this.cleanups.push(() => document.removeEventListener('visibilitychange', vis));

    this.io = new IntersectionObserver(([entry]) => {
      this.flags.onScreen = entry.isIntersecting;
      this.sync();
    });
    this.io.observe(container);

    const lost = (e: Event) => {
      e.preventDefault();
      this.flags.lost = true;
      this.sync();
    };
    const restored = () => {
      this.flags.lost = false;
      this.sync();
    };
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restored);
    this.cleanups.push(() => {
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
    });
  }

  /** Start the render loop. The fps probe starts once the intro has finished (see beginProbe). */
  start(): void {
    this.started = true;
    this.sync();
  }

  /** Reduced-motion toggle: stop everything and hide, or come back. */
  setActive(active: boolean): void {
    this.flags.active = active;
    this.container.classList.toggle('is-hidden', !active);
    this.sync();
  }

  /**
   * Hero load sequence: random cloud → "RAHUL BHIMANI" over 2.2s (expo.out), hold 1s, relax into the field.
   * Skipped (straight to the field) when the page opens scrolled away from the hero.
   */
  playIntro(skip: boolean): void {
    const p = this.particles;
    const u = p.uniforms;
    gsap.to(u.uAlpha, { value: 1, duration: skip ? 0.8 : 0.5, ease: 'power1.out' });
    if (skip) {
      p.setPair('field', 'field');
      p.morph = 1;
      emitScene('assembled');
      gsap.delayedCall(0.8, () => this.beginProbe());
      return;
    }
    this.director.beginIntro(() => {
      this.killIntro();
      emitScene('assembled');
      gsap.delayedCall(0.5, () => this.beginProbe());
    });
    p.setPair('cloud', 'name');
    p.morph = 0;
    this.introTween = gsap.to(u.uMorph, {
      value: 1,
      duration: 2.2,
      ease: 'expo.out',
      onComplete: () => {
        emitScene('assembled');
        this.introTween = gsap.delayedCall(1, () => {
          const relax: gsap.core.Tween = p.morphTo('field', {
            duration: 1.8,
            ease: 'power2.inOut',
            onUpdate: () => {
              this.director.introRelax = relax.progress();
            },
            onComplete: () => this.director.endIntro(),
          });
          this.introTween = relax;
        });
      },
    });
  }

  /**
   * Dev-only: freeze the fully assembled name (no drift, no pointer) at the canvas's current size
   * and return it as an image data URL.
   */
  async capture(type = 'image/png', quality = 0.92): Promise<string> {
    const p = this.particles;
    const u = p.uniforms;
    this.killIntro();
    gsap.killTweensOf(u.uAlpha);
    this.renderer.setPixelRatio(1);
    u.uPixelRatio.value = 1;
    this.resize(true);
    await this.postReady;
    this.director.frozen = false;
    this.director.maxNameScale = 3;
    p.setPair('cloud', 'name');
    p.morph = 1;
    this.director.introActive = true;
    this.director.update(0, 0, 0);
    this.director.frozen = true;
    this.particles.points.rotation.set(0, 0, 0);
    u.uDrift.value = 0;
    u.uTime.value = 0;
    u.uAlpha.value = 1;
    u.uPointerOn.value = 0;
    this.running = false;
    gsap.ticker.remove(this.tick);
    if (this.post) this.post.render(0);
    else this.renderer.render(this.scene, this.camera);
    return this.canvas.toDataURL(type, quality);
  }

  dispose(): void {
    this.disposed = true;
    this.running = false;
    gsap.ticker.remove(this.tick);
    this.killIntro();
    this.io.disconnect();
    this.cleanups.forEach((fn) => fn());
    this.post?.dispose();
    this.particles.dispose();
    this.renderer.dispose();
  }

  // ---------------------------------------------------------------------------

  /**
   * Compile the program once, then upload one shape's buffers per task, so no morph pays for it mid-scroll
   * and no single boot task gets long. Call once, before start().
   */
  async warmUp(yieldTask: () => Promise<void>): Promise<void> {
    const p = this.particles;
    const alpha = p.uniforms.uAlpha.value;
    p.uniforms.uAlpha.value = 0;
    p.setPair('field', 'field');
    // KHR_parallel_shader_compile when available: the link happens off the main thread.
    await this.renderer.compileAsync(this.scene, this.camera);
    for (const name of SHAPE_NAMES) {
      await yieldTask();
      if (this.disposed) return;
      p.setPair(name, name);
      this.renderer.render(this.scene, this.camera);
    }
    p.setPair('field', 'field');
    p.uniforms.uAlpha.value = alpha;
  }

  private killIntro(): void {
    this.introTween?.kill();
    this.introTween = null;
    gsap.killTweensOf(this.particles.uniforms.uMorph);
  }

  private sync(): void {
    const f = this.flags;
    const should = this.started && f.active && f.docVisible && f.onScreen && !f.overlay && !f.lost;
    if (should === this.running) return;
    this.running = should;
    if (should) gsap.ticker.add(this.tick);
    else gsap.ticker.remove(this.tick);
    // A paused probe starts its current window again.
    this.probe.warm = 0;
  }

  private tick = (_t: number, deltaMs: number): void => {
    const dt = Math.min(0.1, Math.max(0, deltaMs / 1000));
    this.time += dt;
    this.particles.uniforms.uTime.value = this.time;
    this.director.update(dt, this.time, window.scrollY);
    if (this.post) this.post.render(this.time);
    else this.renderer.render(this.scene, this.camera);
    if (this.probe.on) this.measure();
  };

  /** One probe per session, after the intro, with every shape already on the GPU. */
  private beginProbe(): void {
    if (this.probed || this.opts.capture) return;
    this.probed = true;
    this.probe = { on: true, warm: 0, frames: 0, start: 0, windows: 0, bad: 0, worst: Infinity };
  }

  /**
   * 1-second windows after a warm-up. Steps down at most once per session, and only after two
   * consecutive bad seconds: high → medium below 50 fps; to low only when clearly below 30 fps.
   */
  private measure(): void {
    const p = this.probe;
    const now = performance.now();
    if ((this.tier.bloom > 0 && !this.post) || p.warm < 20) {
      p.warm++;
      p.start = now;
      p.frames = 0;
      return;
    }
    p.frames++;
    const elapsed = now - p.start;
    if (elapsed < 1000) return;
    const fps = (p.frames * 1000) / elapsed;
    p.windows++;
    p.start = now;
    p.frames = 0;
    if (import.meta.env.DEV) console.debug(`[scene] fps probe ${p.windows}: ${fps.toFixed(1)} on ${this.tier.name}`);

    const limit = this.tier.name === 'high' ? 50 : this.tier.name === 'medium' ? 30 : 0;
    if (fps < limit) {
      p.bad++;
      p.worst = Math.min(p.worst, fps);
    } else {
      p.bad = 0;
    }
    if (p.bad >= 2) {
      const next = this.tier.name === 'high' && p.worst >= 30 ? TIERS.medium : TIERS.low;
      this.applyTier(next, true);
      this.opts.onTierChange(next.name);
      p.on = false;
      return;
    }
    if (p.windows >= 4 || (p.bad === 0 && p.windows >= 2)) p.on = false;
  }

  private applyTier(spec: TierSpec, resize: boolean): void {
    this.tier = spec;
    const u = this.particles.uniforms;
    this.particles.setDrawCount(spec.count);
    const pr = Math.min(window.devicePixelRatio || 1, spec.pixelRatio);
    this.renderer.setPixelRatio(pr);
    u.uPixelRatio.value = pr;
    u.uPointerOn.value = spec.pointer ? 1 : 0;
    this.director.autoRotate = !spec.pointer;
    this.setPost(spec);
    if (resize) this.resize(true);
  }

  private setPost(spec: TierSpec): void {
    const token = ++this.postToken;
    this.post?.dispose();
    this.post = null;
    if (spec.bloom <= 0) {
      this.postReady = Promise.resolve();
      return;
    }
    this.postReady = import('./post')
      .then(({ createPost }) => {
        if (token !== this.postToken) return;
        this.post = createPost(this.renderer, this.scene, this.camera, { bloomScale: spec.bloom, grain: spec.grain });
        this.post.setSize(this.width, this.height, this.renderer.getPixelRatio());
      })
      .catch(() => {
        /* no post-processing: plain render still works */
      });
  }

  private queueResize(): void {
    if (this.resizeQueued) return;
    this.resizeQueued = true;
    requestAnimationFrame(() => {
      this.resizeQueued = false;
      this.resize(false);
    });
  }

  private resize(force: boolean): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    // Mobile URL bar show/hide: the container is 100lvh, so ignore small height-only changes.
    if (!force && w === this.width && Math.abs(h - this.height) < this.height * 0.25) return;
    this.width = w;
    this.height = h;

    const view = computeView(w, h);
    this.camera.aspect = w / h;
    this.camera.position.set(0, 0, view.dist);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.post?.setSize(w, h, this.renderer.getPixelRatio());
    this.director.setView(view, w, h);

    const u = this.particles.uniforms;
    u.uRes.value.set(w, h);
    u.uFocal.value = h / 2 / Math.tan((FOV / 2) * (Math.PI / 180));
    u.uPointerR.value = POINTER_RADIUS;
    u.uSize.value = BASE_SIZE * this.tier.size * (view.dist / BASE_DIST);

    // Big aspect change (rotation, window snap): rebuild the view-dependent shapes off-thread.
    const aspect = w / h;
    if (!this.opts.capture && Math.abs(Math.log(aspect / this.shapeAspect)) > 0.25) {
      this.shapeAspect = aspect;
      this.opts
        .requestShapes(view, ['field', 'name', 'cloud'])
        .then((shapes) => this.particles.updateShapes(shapes))
        .catch(() => {});
    }
  }
}

