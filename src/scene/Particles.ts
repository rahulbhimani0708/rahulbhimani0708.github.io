import { gsap } from 'gsap';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Matrix3,
  Points,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  type IUniform,
} from 'three';
import { RING_AXES, SHAPE_NAMES, type ShapeData, type ShapeName } from './kinds';
import frag from './shaders/particles.frag.glsl?raw';
import vert from './shaders/particles.vert.glsl?raw';

type Slot = ShapeName | 'blend';

interface ShapeAttrs {
  pos: BufferAttribute;
  meta: BufferAttribute;
}

export interface Palette {
  signal: Vector3;
  quantum: Vector3;
  heat: Vector3;
}

const v4 = () => new Vector4();

function makeUniforms(palette: Palette) {
  return {
    uTime: { value: 0 },
    uMorph: { value: 1 },
    uSize: { value: 30 },
    uPixelRatio: { value: 1 },
    uDrift: { value: 0.1 },
    uAlpha: { value: 0 },
    uRes: { value: new Vector2(1, 1) },
    uPointer: { value: new Vector2(-1e4, -1e4) },
    uPointerOn: { value: 0 },
    uPointerR: { value: 120 },
    uFocal: { value: 1 },
    uLayer: { value: v4() },
    uStateRot: { value: new Matrix3() },
    uGate: { value: 0 },
    uWireHi: { value: v4() },
    uReveal: { value: v4() },
    uNodeHi: { value: v4() },
    uRingAxis: { value: RING_AXES.map(([x, y, z]) => new Vector3(x, y, z).normalize()) },
    uRingAngle: { value: v4() },
    uRingHi: { value: v4() },
    uBurst: { value: 0 },
    uParallax: { value: 0 },
    uColA: { value: palette.signal },
    uColB: { value: palette.quantum },
    uColHeat: { value: palette.heat },
    uHue: { value: 0 },
    uHeat: { value: 0 },
    uDim: { value: 1 },
    uRecede: { value: 0 },
    uNameGain: { value: 1 },
    uFieldGain: { value: 1 },
  } satisfies Record<string, IUniform>;
}

export type ParticleUniforms = ReturnType<typeof makeUniforms>;

/**
 * The single particle system. Every shape is a pair of GPU attributes (position + meta) uploaded once;
 * a morph just swaps which pair is bound to aFrom / aTo and drives uMorph.
 */
export class Particles {
  readonly geometry = new BufferGeometry();
  readonly material: ShaderMaterial;
  readonly points: Points;
  readonly uniforms: ParticleUniforms;
  readonly count: number;

  from: Slot = 'field';
  to: Slot = 'field';

  private readonly shapes = new Map<ShapeName, ShapeAttrs>();
  private readonly blend: ShapeAttrs;
  private readonly seeds: Float32Array;

  constructor(count: number, shapes: Record<ShapeName, ShapeData>, palette: Palette) {
    this.count = count;
    for (const name of SHAPE_NAMES) {
      const s = shapes[name];
      this.shapes.set(name, { pos: new BufferAttribute(s.pos, 3), meta: new BufferAttribute(s.meta, 4) });
    }
    this.blend = {
      pos: new BufferAttribute(new Float32Array(count * 3), 3),
      meta: new BufferAttribute(new Float32Array(count * 4), 4),
    };

    this.seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) this.seeds[i] = Math.random();
    this.geometry.setAttribute('aSeed', new BufferAttribute(this.seeds, 1));

    this.uniforms = makeUniforms(palette);
    this.material = new ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: this.uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: AdditiveBlending,
    });

    this.bind('aFrom', 'aFromMeta', this.attrs('field'));
    this.bind('aTo', 'aToMeta', this.attrs('field'));
    this.points = new Points(this.geometry, this.material);
    this.points.frustumCulled = false;
  }

  get morph(): number {
    return this.uniforms.uMorph.value;
  }

  set morph(v: number) {
    this.uniforms.uMorph.value = v;
  }

  get drawCount(): number {
    return Math.min(this.count, this.geometry.drawRange.count);
  }

  /** Draw only the first n particles (shapes are shuffled, so any prefix is an even subsample). */
  setDrawCount(n: number): void {
    this.geometry.setDrawRange(0, Math.min(n, this.count));
  }

  /** Bind a from/to pair. Cheap: attributes are already on the GPU, only the binding changes. */
  setPair(from: Slot, to: Slot): void {
    if (from === this.from && to === this.to) return;
    if (from !== this.from) this.bind('aFrom', 'aFromMeta', this.attrs(from));
    if (to !== this.to) {
      const a = this.attrs(to);
      this.bind('aTo', 'aToMeta', a);
      // three sizes the draw call from `position`; point it at the target so no extra buffer is needed.
      this.geometry.setAttribute('position', a.pos);
    }
    this.from = from;
    this.to = to;
  }

  /**
   * Start a morph from wherever the particles are now to `shape`, returning the tween on uMorph.
   * Mid-morph, the current blend is captured on the CPU so the new morph starts without a jump.
   */
  morphTo(shape: ShapeName, vars: gsap.TweenVars = {}): gsap.core.Tween {
    const m = this.morph;
    if (m >= 0.999) this.setPair(this.to, shape);
    else if (m <= 0.001) this.setPair(this.from, shape);
    else {
      this.captureBlend(m);
      this.from = 'field'; // force a rebind of the blend buffer
      this.setPair('blend', shape);
    }
    this.morph = 0;
    gsap.killTweensOf(this.uniforms.uMorph);
    return gsap.to(this.uniforms.uMorph, { value: 1, duration: 1.6, ease: 'power2.inOut', ...vars });
  }

  /** Replace some shapes in place (e.g. field and name after a big resize). */
  updateShapes(shapes: Partial<Record<ShapeName, ShapeData>>): void {
    for (const [name, data] of Object.entries(shapes) as [ShapeName, ShapeData][]) {
      const a = this.shapes.get(name);
      if (!a || data.pos.length !== a.pos.array.length) continue;
      (a.pos.array as Float32Array).set(data.pos);
      (a.meta.array as Float32Array).set(data.meta);
      a.pos.needsUpdate = true;
      a.meta.needsUpdate = true;
    }
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }

  private attrs(slot: Slot): ShapeAttrs {
    return slot === 'blend' ? this.blend : (this.shapes.get(slot) as ShapeAttrs);
  }

  private bind(posName: string, metaName: string, a: ShapeAttrs): void {
    this.geometry.setAttribute(posName, a.pos);
    this.geometry.setAttribute(metaName, a.meta);
  }

  /** CPU copy of the shader's base blend (without drift or per-shape motion). */
  private captureBlend(m: number): void {
    const A = this.attrs(this.from);
    const B = this.attrs(this.to);
    const ap = A.pos.array as Float32Array;
    const bp = B.pos.array as Float32Array;
    const am = A.meta.array as Float32Array;
    const bm = B.meta.array as Float32Array;
    const op = new Float32Array(ap.length);
    const om = new Float32Array(am.length);
    for (let i = 0; i < this.count; i++) {
      let k = Math.min(1, Math.max(0, m * 1.4 - this.seeds[i] * 0.4));
      k = k * k * (3 - 2 * k);
      for (let c = 0; c < 3; c++) op[i * 3 + c] = ap[i * 3 + c] + (bp[i * 3 + c] - ap[i * 3 + c]) * k;
      const src = k < 0.5 ? am : bm;
      for (let c = 0; c < 4; c++) om[i * 4 + c] = src[i * 4 + c];
    }
    (this.blend.pos.array as Float32Array).set(op);
    (this.blend.meta.array as Float32Array).set(om);
    this.blend.pos.needsUpdate = true;
    this.blend.meta.needsUpdate = true;
  }
}
