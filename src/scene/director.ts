import { Matrix4, Quaternion, Vector3, type Object3D } from 'three';
import type { ShapeName, ViewInfo } from './kinds';
import type { Rect } from './layout';
import type { Particles } from './Particles';
import { NAME_HALF_WIDTH } from './shapes/name';
import { SEGMENTS, sceneState as S } from './state';

interface Style {
  hue: number; // 0 signal .. 1 quantum
  heat: number;
  dim: number;
  recede: number;
}

/** Where a key sits: full screen, the free content column / band, or the contact anchor. */
type Place = 'full' | 'content' | 'anchor';

interface Key {
  shape: ShapeName;
  style: Style;
  place: Place;
}

const st = (hue: number, dim = 1, heat = 0, recede = 0): Style => ({ hue, heat, dim, recede });

/**
 * Scroll keyframes, in page order. Segment i (scrubbed by the choreography) morphs KEYS[i] → KEYS[i + 1].
 * Hero field → Aillegent network → Quantum bloch → lattice → Work field (dimmed to 35%, receding)
 * → Teaching constellation → Capabilities rings → Contact point.
 */
export const KEYS: Key[] = [
  { shape: 'field', style: st(0.2, 1), place: 'full' },
  { shape: 'network', style: st(0), place: 'content' },
  { shape: 'bloch', style: st(1), place: 'content' },
  { shape: 'lattice', style: st(1), place: 'content' },
  { shape: 'field', style: st(0.15, 0.35, 0, 1), place: 'full' },
  { shape: 'constellation', style: st(0.12), place: 'content' },
  { shape: 'rings', style: st(0.45), place: 'full' },
  { shape: 'point', style: st(0.3, 1, 1), place: 'anchor' },
];
if (KEYS.length !== SEGMENTS + 1) throw new Error('KEYS / SEGMENTS mismatch');

const INTRO_STYLE = st(0.1, 1);

/** Half-extents (world units) of each shape, to fit it into its slot. */
const EXTENT: Partial<Record<ShapeName, [number, number]>> = {
  network: [3.6, 2.9],
  bloch: [3.0, 3.0],
  lattice: [4.3, 2.2],
  constellation: [4.1, 3.3],
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2); // power2.inOut
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const approach = (cur: number, target: number, dt: number, rate = 8) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

/** Ring spin speeds (rad/s), kept so the outer edge moves < 0.3 units/s. Hover multiplies by 3. */
const RING_SPEED = [0.15, -0.11, 0.085, -0.065];

const UP = new Vector3(0, 1, 0);
const tmpV = new Vector3();
const tmpQ = new Quaternion();
const tmpM = new Matrix4();

interface Focus {
  x: number;
  y: number;
  s: number;
  dim: number;
}

/**
 * Translates scroll/interaction state into particle uniforms every frame (no allocations per frame).
 * The intro (cloud → name → field) runs on its own tweens until the visitor scrolls.
 */
export class Director {
  introActive = false;
  /** 0..1 progress of the name → field relax, for the intro colour/dim/placement blend. */
  introRelax = 0;
  autoRotate = false;
  /** Capture mode: the stage sets the pair/uniforms once and nothing here changes them. */
  frozen = false;
  /** Name height / width, from the mask (1 or 2 lines). */
  nameAspect = 0.2;
  /** Upper bound on the name's scale (raised for still captures so the name fills the frame). */
  maxNameScale = 1;

  private hover = { layer: [0, 0, 0, 0], wire: [0, 0, 0, 0], node: [0, 0, 0, 0], ring: [0, 0, 0, 0] };
  private ringAngle = [0, 0, 0, 0];
  private onIntroEnd: (() => void) | null = null;
  private view: ViewInfo = { hw: 1, hh: 1, dist: 1 };
  private width = 1;
  private height = 1;
  private style: Style = st(0);
  private fa: Focus = { x: 0, y: 0, s: 1, dim: 1 };
  private fb: Focus = { x: 0, y: 0, s: 1, dim: 1 };
  private fn: Focus = { x: 0, y: 0, s: 1, dim: 1 };

  constructor(
    private readonly particles: Particles,
    private readonly object: Object3D,
  ) {}

  setView(view: ViewInfo, width: number, height: number): void {
    this.view = view;
    this.width = width;
    this.height = height;
  }

  beginIntro(onEnd: () => void): void {
    this.introActive = true;
    this.onIntroEnd = onEnd;
  }

  endIntro(): void {
    if (!this.introActive) return;
    this.introActive = false;
    this.introRelax = 1;
    const cb = this.onIntroEnd;
    this.onIntroEnd = null;
    cb?.();
  }

  update(dt: number, time: number, scrollY: number): void {
    if (this.frozen) return;
    const p = this.particles;
    const u = p.uniforms;

    // --- Which pair is on screen, its style and placement ---
    let seg = -1;
    for (let i = SEGMENTS - 1; i >= 0; i--) {
      if (S.seg[i] > 0.0005) {
        seg = i;
        break;
      }
    }
    const style = this.style;
    let t: number;
    if (seg >= 0) {
      if (this.introActive) this.endIntro();
      const a = KEYS[seg];
      const b = KEYS[seg + 1];
      p.setPair(a.shape, b.shape);
      p.morph = S.seg[seg];
      t = ease(S.seg[seg]);
      this.mixStyle(a.style, b.style, t);
      this.place(a.shape, a.place, this.fa);
      this.place(b.shape, b.place, this.fb);
    } else if (this.introActive) {
      t = this.introRelax;
      this.mixStyle(INTRO_STYLE, KEYS[0].style, t);
      // cloud → name: move into the name slot as it assembles; name → field: back to full screen.
      if (p.to === 'name') {
        this.place('cloud', 'full', this.fa);
        this.place('name', 'content', this.fb);
        t = ease(clamp01(p.morph));
      } else {
        this.place('name', 'content', this.fa);
        this.place('field', 'full', this.fb);
      }
    } else {
      p.setPair('field', 'field');
      p.morph = 1;
      t = 1;
      this.mixStyle(KEYS[0].style, KEYS[0].style, 1);
      this.place('field', 'full', this.fa);
      this.place('field', 'full', this.fb);
    }
    u.uHue.value = style.hue;
    u.uHeat.value = style.heat;
    u.uDim.value = style.dim * lerp(this.fa.dim, this.fb.dim, t);
    u.uRecede.value = style.recede;
    const fx = lerp(this.fa.x, this.fb.x, t);
    const fy = lerp(this.fa.y, this.fb.y, t);
    const fs = lerp(this.fa.s, this.fb.s, t);
    this.object.position.set(fx, fy, 0);
    this.object.scale.setScalar(fs);
    u.uNameGain.value = this.nameGain();
    // Same particle count on a smaller screen = denser field; keep its brightness per px similar.
    u.uFieldGain.value = Math.min(1, Math.sqrt((this.width * this.height) / 900000) * (12000 / Math.max(1, p.drawCount)) ** 0.25);

    // --- Hover easing ---
    const h = this.hover;
    for (let i = 0; i < 4; i++) {
      h.layer[i] = approach(h.layer[i], S.hoverLayer[i], dt);
      h.wire[i] = approach(h.wire[i], Math.max(S.hoverWire[i], S.stepWire === i ? 0.75 : 0), dt, 5);
      h.node[i] = approach(h.node[i], S.hoverNode[i], dt);
      h.ring[i] = approach(h.ring[i], S.hoverRing[i], dt, 4);
    }

    // --- Aillegent: input layer lights on entry, then one layer per card ---
    const ail = S.ailP;
    u.uLayer.value.set(
      smooth(0, 0.04, ail),
      Math.max(smooth(0.02, 0.1, ail), h.layer[0]),
      Math.max(smooth(0.34, 0.42, ail), h.layer[1]),
      Math.max(smooth(0.67, 0.75, ail), h.layer[2]),
    );

    // --- Quantum: state vector sweeps around the sphere; gates fire left → right ---
    const bp = S.blochP;
    const phi = -0.6 + bp * Math.PI * 2.4;
    const theta = Math.PI * (0.3 + 0.22 * Math.sin(bp * Math.PI * 2));
    tmpV.set(Math.sin(theta) * Math.cos(phi), Math.cos(theta), Math.sin(theta) * Math.sin(phi));
    tmpQ.setFromUnitVectors(UP, tmpV);
    tmpM.makeRotationFromQuaternion(tmpQ);
    u.uStateRot.value.setFromMatrix4(tmpM);
    u.uGate.value = S.gateP;
    u.uWireHi.value.set(h.wire[0], h.wire[1], h.wire[2], h.wire[3]);

    // --- Teaching: lines draw out one card (quarter) at a time ---
    const tp = S.teachP * 4;
    u.uReveal.value.set(clamp01(tp), clamp01(tp - 1), clamp01(tp - 2), clamp01(tp - 3));
    u.uNodeHi.value.set(h.node[0], h.node[1], h.node[2], h.node[3]);

    // --- Capabilities: rings at different speeds, hovered group's ring spins faster ---
    for (let i = 0; i < 4; i++) this.ringAngle[i] += dt * RING_SPEED[i] * (1 + 3 * h.ring[i]);
    u.uRingAngle.value.set(this.ringAngle[0], this.ringAngle[1], this.ringAngle[2], this.ringAngle[3]);
    u.uRingHi.value.set(h.ring[0], h.ring[1], h.ring[2], h.ring[3]);

    // --- Contact burst, Work parallax ---
    u.uBurst.value = S.burst;
    u.uParallax.value = scrollY * 0.0012;

    // --- Bloch drag-to-orbit (damped), only while the sphere is on screen ---
    const wBloch = this.weightOf('bloch');
    S.blochWeight = wBloch;
    const o = S.orbit;
    const damp = Math.pow(0.9, dt * 60);
    o.yaw += o.vYaw * dt * 60;
    o.pitch = Math.max(-1.1, Math.min(1.1, o.pitch + o.vPitch * dt * 60));
    o.vYaw *= damp;
    o.vPitch *= damp;
    if (wBloch < 0.01) {
      o.yaw = approach(o.yaw, 0, dt, 2);
      o.pitch = approach(o.pitch, 0, dt, 2);
    }
    const auto = this.autoRotate ? Math.sin(time * 0.06) * 0.35 : 0;
    this.object.rotation.set((0.32 + o.pitch) * wBloch, (-0.45 + o.yaw) * wBloch + auto, 0);
  }

  // ---------------------------------------------------------------------------

  private mixStyle(a: Style, b: Style, t: number): void {
    const s = this.style;
    s.hue = lerp(a.hue, b.hue, t);
    s.heat = lerp(a.heat, b.heat, t);
    s.dim = lerp(a.dim, b.dim, t);
    s.recede = lerp(a.recede, b.recede, t);
  }

  /** Converts a viewport rect into a world-space centre + uniform scale that fits `shape` inside it. */
  private place(shape: ShapeName, place: Place, out: Focus): void {
    out.x = 0;
    out.y = 0;
    out.s = 1;
    out.dim = 1;
    const L = S.layout;
    if (place === 'full' || !L) return;
    const { hw, hh } = this.view;
    const W = this.width;
    const H = this.height;
    const toX = (px: number) => (px / W - 0.5) * 2 * hw;
    const toY = (py: number) => (0.5 - py / H) * 2 * hh;
    if (place === 'anchor') {
      out.x = toX(S.anchor.x);
      out.y = toY(S.anchor.y);
      out.dim = S.anchor.alpha;
      return;
    }
    const stage = S.stage;
    const r: Rect =
      shape === 'name'
        ? L.name
        : stage
          ? stage[shape === 'network' ? 'aillegent' : shape === 'constellation' ? 'teaching' : 'quantum']
          : L.content;
    const ext: [number, number] = shape === 'name' ? [NAME_HALF_WIDTH, NAME_HALF_WIDTH * this.nameAspect] : (EXTENT[shape] ?? [4, 4]);
    const halfW = (r.w / W) * hw;
    const halfH = (r.h / H) * hh;
    out.x = toX(r.x + r.w / 2);
    out.y = toY(r.y + r.h / 2);
    out.s = Math.min(shape === 'name' ? this.maxNameScale : 1, (halfW * 0.92) / ext[0], (halfH * 0.92) / ext[1]);
  }

  /** Brightness for the name so a small, dense name stays particles instead of a solid slab. */
  private nameGain(): number {
    const p = this.particles;
    const L = S.layout;
    if (!L) return 1;
    this.place('name', 'content', this.fn);
    const scale = this.fn.s;
    const pxPerUnit = this.width / (2 * this.view.hw);
    const wPx = NAME_HALF_WIDTH * 2 * scale * pxPerUnit;
    const inkArea = wPx * wPx * this.nameAspect * 0.32;
    const sizePx = (p.uniforms.uSize.value / this.view.dist) * 0.9;
    const coverage = (p.drawCount * Math.PI * sizePx * sizePx * 0.12) / Math.max(1, inkArea);
    return Math.max(0.3, Math.min(1, 0.8 / coverage));
  }

  /** How much of `shape` is currently on screen (0..1). */
  private weightOf(shape: ShapeName): number {
    const p = this.particles;
    const m = clamp01(p.morph);
    return (p.from === shape ? 1 - m : 0) + (p.to === shape ? m : 0);
  }
}
