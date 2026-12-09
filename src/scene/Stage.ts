import { gsap } from 'gsap';
import { Color, LinearSRGBColorSpace, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { Director } from './director';
import { emitScene } from './events';
import type { ShapeData, ShapeName, ViewInfo } from './kinds';
import { Particles, type Palette } from './Particles';
import type { Post } from './post';
import { TIERS, type TierName, type TierSpec } from './tier';
import { BASE_DIST, FOV, computeView } from './view';

export interface StageOptions {
  tier: TierName;
  count: number;
  shapes: Record<ShapeName, ShapeData>;
  view: ViewInfo;
  /** Rebuild some shapes for a new view (big aspect change); resolves with the new buffers. */
  requestShapes: (view: ViewInfo, only: ShapeName[]) => Promise<Partial<Record<ShapeName, ShapeData>>>;
  onTierChange: (tier: TierName) => void;
}

/** Hex colour → raw (non-colour-managed) RGB, so particles match the CSS tokens exactly. */
function cssColor(name: string, fallback: string): Vector3 {
  const hex = (getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback).replace('#', '');
  const n = parseInt(hex.length === 3 ? hex.replace(/./g, '$&$&') : hex, 16);
  return new Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

const BASE_SIZE = 44;
const POINTER_RADIUS = 120;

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
  private postToken = 0;
  private shapeAspect: number;
  private width = 1;
  private height = 1;
  private time = 0;
  private running = false;
  private flags = { active: true, docVisible: !document.hidden, onScreen: true, overlay: false, lost: false };
  private probe = { on: false, warm: 0, frames: 0, start: 0, runs: 0 };
  private introTween: gsap.core.Tween | gsap.core.Tween[] | null = null;
  private resizeQueued = false;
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
    });
    this.renderer.outputColorSpace = LinearSRGBColorSpace;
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

  /** Start rendering and measure fps for one second to settle the tier. */
  start(): void {
    this.started = true;
    this.probe = { on: true, warm: 0, frames: 0, start: 0, runs: 0 };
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
      return;
    }
    this.director.beginIntro(() => {
      this.killIntro();
      emitScene('assembled');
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

  dispose(): void {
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

  private killIntro(): void {
    if (this.introTween) {
      const list = Array.isArray(this.introTween) ? this.introTween : [this.introTween];
      list.forEach((t) => t.kill());
    }
    this.introTween = null;
    gsap.killTweensOf(this.particles.uniforms.uMorph);
  }

  private sync(): void {
    const f = this.flags;
    const should = f.active && f.docVisible && f.onScreen && !f.overlay && !f.lost;
    if (should === this.running) return;
    this.running = should;
    if (should) {
      gsap.ticker.add(this.tick);
      // Restart a probe interrupted by a hidden tab.
      if (this.probe.on) this.probe.warm = this.probe.frames = 0;
    } else {
      gsap.ticker.remove(this.tick);
    }
  }

  private tick = (_t: number, deltaMs: number): void => {
    const dt = Math.min(0.1, Math.max(0, deltaMs / 1000));
    this.time += dt;
    const u = this.particles.uniforms;
    u.uTime.value = this.time;
    this.director.update(dt, this.time, window.scrollY);
    if (this.post) this.post.render(this.time);
    else this.renderer.render(this.scene, this.camera);
    if (this.probe.on) this.measure();
  };

  /** 1-second fps probe after a short warm-up (shader compile, first uploads). Can only lower the tier. */
  private measure(): void {
    const p = this.probe;
    const now = performance.now();
    // Measure the full cost of the tier: wait for the post-processing chunk on blooming tiers.
    if (this.tier.bloom > 0 && !this.post) p.warm = 0;
    if (p.warm < 30) {
      p.warm++;
      p.start = now;
      p.frames = 0;
      return;
    }
    p.frames++;
    const elapsed = now - p.start;
    if (elapsed < 1000) return;
    const fps = (p.frames * 1000) / elapsed;
    p.runs++;
    if (import.meta.env.DEV) console.debug(`[scene] fps probe ${p.runs}: ${fps.toFixed(1)} on ${this.tier.name}`);
    let next: TierSpec = this.tier;
    // One step per probe: start-up hitches can make a single second look worse than it is.
    if (this.tier.name === 'high' && fps < 50) next = TIERS.medium;
    else if (this.tier.name === 'medium' && fps < 40) next = TIERS.low;
    const downgraded = next !== this.tier;
    if (downgraded) {
      this.applyTier(next, true);
      this.opts.onTierChange(next.name);
    }
    // Re-check once after a downgrade, unless already at the floor.
    p.on = downgraded && next.name !== 'low' && p.runs < 3;
    p.warm = 0;
    p.frames = 0;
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
    if (spec.bloom <= 0) return;
    import('./post')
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

    const u = this.particles.uniforms;
    u.uRes.value.set(w, h);
    u.uFocal.value = h / 2 / Math.tan((FOV / 2) * (Math.PI / 180));
    u.uPointerR.value = POINTER_RADIUS;
    u.uSize.value = BASE_SIZE * this.tier.size * (view.dist / BASE_DIST);

    // Big aspect change (rotation, window snap): rebuild the view-dependent shapes off-thread.
    const aspect = w / h;
    if (Math.abs(Math.log(aspect / this.shapeAspect)) > 0.25) {
      this.shapeAspect = aspect;
      this.opts
        .requestShapes(view, ['field', 'name', 'cloud', 'point'])
        .then((shapes) => this.particles.updateShapes(shapes))
        .catch(() => {});
    }
  }
}

