import { BLOCH_R, Kind, type ShapeData } from '../kinds';
import { Builder, gauss, mulberry32, range, unitVec } from './util';

/** Bloch sphere: surface points, great circles, x/y/z axes and a state-vector arrow (rotated in the shader). */
export function bloch(n: number): ShapeData {
  const rng = mulberry32(71);
  const b = new Builder(n);
  const R = BLOCH_R;

  const surface = Math.round(n * 0.6);
  for (let i = 0; i < surface; i++) {
    const [x, y, z] = unitVec(rng);
    b.push(x * R, y * R, z * R, Kind.SPHERE, 0, 0, rng());
  }
  // Equator and two meridians give the sphere its "instrument" read.
  const circles = Math.round(n * 0.15);
  for (let i = 0; i < circles; i++) {
    const a = rng() * Math.PI * 2;
    const c = Math.cos(a) * R;
    const s = Math.sin(a) * R;
    const which = i % 3;
    const j = gauss(rng) * 0.01;
    if (which === 0) b.push(c + j, j, s, Kind.SPHERE, 1, 0, rng());
    else if (which === 1) b.push(c, s + j, j, Kind.SPHERE, 1, 0, rng());
    else b.push(j, s, c + j, Kind.SPHERE, 1, 0, rng());
  }
  const axes = Math.round(n * 0.12);
  for (let i = 0; i < axes; i++) {
    const t = range(rng, -1.3, 1.3) * R;
    const j1 = gauss(rng) * 0.01;
    const j2 = gauss(rng) * 0.01;
    const which = i % 3;
    if (which === 0) b.push(t, j1, j2, Kind.AXIS, 0);
    else if (which === 1) b.push(j1, t, j2, Kind.AXIS, 1);
    else b.push(j1, j2, t, Kind.AXIS, 2);
  }
  // Pole markers |0> and |1>.
  const poles = Math.round(n * 0.03);
  for (let i = 0; i < poles; i++) {
    const sgn = i % 2 ? -1 : 1;
    b.push(gauss(rng) * 0.05, sgn * R + gauss(rng) * 0.05, gauss(rng) * 0.05, Kind.SPHERE, 2, 0, rng());
  }
  // State vector along +Y: shaft then a cone head. param = r in 0..1.
  const vec = b.left;
  for (let i = 0; i < vec; i++) {
    if (i < vec * 0.62) {
      const r = rng();
      b.push(gauss(rng) * 0.018, r * R * 0.9, gauss(rng) * 0.018, Kind.VECTOR, 0, r * 0.9);
    } else {
      const h = rng();
      const rad = (1 - h) * 0.14 * Math.sqrt(rng());
      const a = rng() * Math.PI * 2;
      const y = (0.88 + h * 0.12) * R;
      b.push(Math.cos(a) * rad, y, Math.sin(a) * rad, Kind.VECTOR, 0, y / R);
    }
  }
  return b.finish(rng);
}
