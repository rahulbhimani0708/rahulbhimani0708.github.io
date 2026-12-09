export type ScenePhase = 'ready' | 'assembled' | 'fallback';

let assembled = false;

/** Contract with the UI agent: window event `rb:scene` with detail.phase. 'assembled' fires once per visit. */
export function emitScene(phase: ScenePhase): void {
  if (phase === 'assembled') {
    if (assembled) return;
    assembled = true;
  }
  window.dispatchEvent(new CustomEvent('rb:scene', { detail: { phase } }));
}
