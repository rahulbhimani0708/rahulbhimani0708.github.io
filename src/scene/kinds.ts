/**
 * Shared between the shape worker, the CPU director and the vertex shader.
 * Every particle in every shape carries a meta vec4: (kind, group, param, extra).
 * The numeric values are mirrored as plain numbers in particles.vert.glsl.
 */
export const Kind = {
  FIELD: 0, // group -, param depth01
  HUB: 1, // group layer
  EDGE: 2, // group source layer, param t along edge, extra phase
  SPHERE: 3,
  AXIS: 4,
  VECTOR: 5, // param r (0..1) along the state vector; position stored pointing +Y
  WIRE: 6, // group wire, param x01
  GATE: 7, // group wire, param x01 of the gate column
  CENTRE: 8,
  NODE: 9, // group programme card
  LINE: 10, // group programme card, param t from centre
  RING: 11, // group ring
  CORE: 12,
  POINT: 13,
  NAME: 14,
  CLOUD: 15,
} as const;

export const SHAPE_NAMES = ['cloud', 'name', 'field', 'network', 'bloch', 'lattice', 'constellation', 'rings', 'point'] as const;
export type ShapeName = (typeof SHAPE_NAMES)[number];

export interface ShapeData {
  pos: Float32Array; // xyz per particle
  meta: Float32Array; // kind, group, param, extra per particle
}

/** World-space description of what the camera sees at z = 0, sent to the worker. */
export interface ViewInfo {
  hw: number; // half width at z = 0
  hh: number; // half height at z = 0
  dist: number; // camera distance
}

/** Lit pixels of "RAHUL BHIMANI", x/y in [-0.5, 0.5] of the mask width (y scaled by the same factor). */
export interface NameMask {
  pts: Float32Array;
  aspect: number; // mask height / width
}

export interface ShapeRequest {
  id: number;
  count: number;
  view: ViewInfo;
  mask: NameMask;
  only?: ShapeName[];
}

export interface ShapeResponse {
  id: number;
  shapes: Partial<Record<ShapeName, ShapeData>>;
}

/** Ring tilt axes (unit normals), used by the worker to build rings and by the shader to spin them. */
export const RING_AXES: readonly [number, number, number][] = [
  [0.0, 0.94, 0.34],
  [0.5, 0.8, -0.33],
  [-0.55, 0.75, 0.37],
  [0.2, 0.55, -0.81],
];
export const RING_RADII = [1.35, 2.0, 2.65, 3.3] as const;

/** Bloch sphere radius and lattice geometry, shared with the director. */
export const BLOCH_R = 2.3;
