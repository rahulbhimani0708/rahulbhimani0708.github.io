import { Quaternion, Matrix4, Vector3, type Object3D } from 'three';
import type { ShapeName } from './kinds';
import type { Particles } from './Particles';
import { SEGMENTS, sceneState as S } from './state';

interface Style {
  hue: number; // 0 signal .. 1 quantum
  heat: number;
  dim: number;
  recede: number;
}

interface Key {
  shape: ShapeName;
  style: Style;
}

const st = (hue: number, dim = 1, heat = 0, recede = 0): Style => ({ hue, heat, dim, recede });

/**
 * Scroll keyframes, in page order. Segment i (scrubbed by the choreography) morphs KEYS[i] → KEYS[i + 1].
 * Hero field → Aillegent network → Quantum bloch → lattice → Work field (dimmed to 35%, receding)
 * → Teaching constellation → Capabilities rings → Contact point.
 */
export const KEYS: Key[] = [
  { shape: 'field', style: st(0.2, 1) },
  { shape: 'network', style: st(0) },
  { shape: 'bloch', style: st(1) },
  { shape: 'lattice', style: st(1) },
  { shape: 'field', style: st(0.15, 0.35, 0, 1) },
  { shape: 'constellation', style: st(0.12) },
  { shape: 'rings', style: st(0.45) },
  { shape: 'point', style: st(0.3, 1, 1) },
];
if (KEYS.length !== SEGMENTS + 1) throw new Error('KEYS / SEGMENTS mismatch');

const INTRO_STYLE = st(0.1, 1);

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2); // power2.inOut
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const approach = (cur: number, target: number, dt: number, rate = 8) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

/** Ring spin speeds (rad/s), kept so the outer edge moves < 0.3 units/s. Hover multiplies by 3. */
const RING_SPEED = [0.15, -0.11, 0.085, -0.065];

const UP = new Vector3(0, 1, 0);
const tmpV = new Vector3();
const tmpQ = new Quaternion();
const tmpM = new Matrix4();

/**
 * Translates scroll/interaction state into particle uniforms every frame.
 * The intro (cloud → name → field) runs on its own tweens until the visitor scrolls.
 */
export class Director {
  introActive = false;
  /** 0..1 progress of the name → field relax, for the intro colour/dim blend. */
  introRelax = 0;
  autoRotate = false;
  private hover = { layer: [0, 0, 0, 0], wire: [0, 0, 0, 0], node: [0, 0, 0, 0], ring: [0, 0, 0, 0] };
  private ringAngle = [0, 0, 0, 0];
  private onIntroEnd: (() => void) | null = null;

  constructor(
    private readonly particles: Particles,
    private readonly object: Object3D,
  ) {}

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
    const p = this.particles;
    const u = p.uniforms;

    // --- Which pair is on screen ---
    let seg = -1;
    for (let i = SEGMENTS - 1; i >= 0; i--) {
      if (S.seg[i] > 0.0005) {
        seg = i;
        break;
      }
    }
    let style: Style;
    if (seg >= 0) {
      if (this.introActive) this.endIntro();
      const a = KEYS[seg];
      const b = KEYS[seg + 1];
      p.setPair(a.shape, b.shape);
      p.morph = S.seg[seg];
      const t = ease(S.seg[seg]);
      style = {
        hue: lerp(a.style.hue, b.style.hue, t),
        heat: lerp(a.style.heat, b.style.heat, t),
        dim: lerp(a.style.dim, b.style.dim, t),
        recede: lerp(a.style.recede, b.style.recede, t),
      };
    } else if (this.introActive) {
      const t = this.introRelax;
      const k = KEYS[0].style;
      style = { hue: lerp(INTRO_STYLE.hue, k.hue, t), heat: 0, dim: lerp(INTRO_STYLE.dim, k.dim, t), recede: 0 };
    } else {
      p.setPair('field', 'field');
      p.morph = 1;
      style = KEYS[0].style;
    }
    u.uHue.value = style.hue;
    u.uHeat.value = style.heat;
    u.uDim.value = style.dim;
    u.uRecede.value = style.recede;

    // --- Hover easing ---
    const h = this.hover;
    for (let i = 0; i < 4; i++) {
      h.layer[i] = approach(h.layer[i], S.hoverLayer[i], dt);
      h.wire[i] = approach(h.wire[i], S.hoverWire[i], dt);
      h.node[i] = approach(h.node[i], S.hoverNode[i], dt);
      h.ring[i] = approach(h.ring[i], S.hoverRing[i], dt, 4);
    }

    // --- Aillegent: layer 0 (input) lights first, then one layer per card; card i hover → layer i + 1 ---
    const ail = S.ailP;
    u.uLayer.value.set(
      smooth(0, 0.12, ail),
      Math.max(smooth(0.2, 0.36, ail), h.layer[0]),
      Math.max(smooth(0.45, 0.61, ail), h.layer[1]),
      Math.max(smooth(0.7, 0.86, ail), h.layer[2]),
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
    u.uReveal.value.set(
      Math.min(1, Math.max(0, tp)),
      Math.min(1, Math.max(0, tp - 1)),
      Math.min(1, Math.max(0, tp - 2)),
      Math.min(1, Math.max(0, tp - 3)),
    );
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
      // Ease back to rest while the sphere is away.
      o.yaw = approach(o.yaw, 0, dt, 2);
      o.pitch = approach(o.pitch, 0, dt, 2);
    }
    const auto = this.autoRotate ? Math.sin(time * 0.06) * 0.35 : 0;
    this.object.rotation.set((0.32 + o.pitch) * wBloch, (-0.45 + o.yaw) * wBloch + auto, 0);
  }

  /** How much of `shape` is currently on screen (0..1). */
  private weightOf(shape: ShapeName): number {
    const p = this.particles;
    const m = Math.min(1, Math.max(0, p.morph));
    return (p.from === shape ? 1 - m : 0) + (p.to === shape ? m : 0);
  }
}
