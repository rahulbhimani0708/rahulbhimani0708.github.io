import type { ShapeRequest, ShapeResponse } from './kinds';
import { buildShapes } from './shapes';

/** Builds every shape off the main thread and transfers the buffers back. */
const scope = self as unknown as {
  onmessage: ((e: MessageEvent<ShapeRequest>) => void) | null;
  postMessage(msg: ShapeResponse, transfer: Transferable[]): void;
};

scope.onmessage = (e) => {
  const shapes = buildShapes(e.data);
  const transfer: Transferable[] = [];
  for (const s of Object.values(shapes)) if (s) transfer.push(s.pos.buffer, s.meta.buffer);
  scope.postMessage({ id: e.data.id, shapes }, transfer);
};
