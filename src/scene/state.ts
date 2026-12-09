/**
 * Plain scroll/interaction state shared by the choreography (writes) and the stage (reads each frame).
 * No three.js here, so the scroll wiring works before (or without) the WebGL chunk.
 */
import type { Rect, SceneLayout } from './layout';

export const SEGMENTS = 7;

export const sceneState = {
  /** Scrubbed morph progress per scroll segment (see KEYS in director.ts). */
  seg: new Array<number>(SEGMENTS).fill(0),
  /** Aillegent: layers light up card by card (0..1). */
  ailP: 0,
  /** Quantum part 1: state vector rotation (0..1). */
  blochP: 0,
  /** Quantum part 2: gates light left to right (0..1). */
  gateP: 0,
  /** Teaching: lines draw out card by card (0..1). */
  teachP: 0,
  /** Hover targets (0/1); the stage eases toward them. */
  hoverLayer: [0, 0, 0, 0],
  hoverWire: [0, 0, 0, 0],
  hoverNode: [0, 0, 0, 0],
  hoverRing: [0, 0, 0, 0],
  /** Quantum tile currently shown in the pinned deck (-1 none): its wire is highlighted. */
  stepWire: -1,
  /** Bloch drag-to-orbit: angular velocity added by pointer drags (rad per frame at 60fps). */
  orbit: { yaw: 0, pitch: 0, vYaw: 0, vPitch: 0 },
  /** How much the Bloch sphere is on screen (written by the stage, read by the drag handler). */
  blochWeight: 0,
  /** Contact burst 0..1. */
  burst: 0,
  /** Where shapes may sit on screen (measured from the DOM on every refresh). */
  layout: null as SceneLayout | null,
  /** Small screens: the reserved area above each scene section's heading, tracked while scrolling. */
  stage: null as null | Record<'aillegent' | 'quantum' | 'teaching', Rect>,
  /** Contact point anchor in viewport px, and its fade (0 near the footer / off screen). */
  anchor: { x: 0, y: 0, alpha: 1 },
};

export type SceneState = typeof sceneState;
