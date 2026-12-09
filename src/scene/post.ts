import { Vector2, type Camera, type Scene, type WebGLRenderer } from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import grainFrag from './shaders/grain.frag.glsl?raw';
import fullscreenVert from './shaders/fullscreen.vert.glsl?raw';

export interface PostOptions {
  /** Bloom resolution scale: 1 full (high tier), 0.5 half (medium tier). */
  bloomScale: number;
  /** Film grain on (high tier only); the vignette is always on. */
  grain: boolean;
}

export interface Post {
  render(time: number): void;
  setSize(width: number, height: number, pixelRatio: number): void;
  dispose(): void;
}

/** UnrealBloomPass (0.8, 0.4, 0.2) plus one final vignette + film-grain pass. Loaded only on tiers that bloom. */
export function createPost(renderer: WebGLRenderer, scene: Scene, camera: Camera, opts: PostOptions): Post {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  const bloom = new UnrealBloomPass(new Vector2(256, 256), 0.8, 0.4, 0.2);
  // Medium tier: run the whole bloom chain at reduced resolution.
  const bloomSetSize = bloom.setSize.bind(bloom);
  bloom.setSize = (w: number, h: number) => bloomSetSize(Math.max(1, Math.round(w * opts.bloomScale)), Math.max(1, Math.round(h * opts.bloomScale)));
  composer.addPass(bloom);

  const finalPass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uTime: { value: 0 },
      uGrain: { value: opts.grain ? 0.035 : 0 },
      uVignette: { value: 0.55 },
    },
    vertexShader: fullscreenVert,
    fragmentShader: grainFrag,
  });
  composer.addPass(finalPass);

  return {
    render(time) {
      finalPass.uniforms.uTime.value = time;
      composer.render();
    },
    setSize(width, height, pixelRatio) {
      composer.setPixelRatio(pixelRatio);
      composer.setSize(width, height);
    },
    dispose() {
      bloom.dispose();
      finalPass.dispose();
      composer.dispose();
    },
  };
}
