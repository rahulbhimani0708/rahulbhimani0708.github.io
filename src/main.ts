/**
 * Boot. Each block below is owned by one workstream; edit only your own block.
 */
import '@fontsource/space-grotesk/latin-600.css';
import '@fontsource/space-grotesk/latin-700.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/jetbrains-mono/latin-400.css';

import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/sections.css';

import { initWorkFilter } from './sections/work';
import { initForm } from './ui/form';
import { initNav } from './ui/nav';
import { initOverlay } from './ui/overlay';
import { initPrefs } from './ui/prefs';

// --- core (phases 1–2) ---
initNav();
initPrefs();
initWorkFilter();
initOverlay();
initForm();

// --- SCENE + SCROLL (phases 3–4, scene agent) ---
// Lenis + ScrollTrigger choreography start now; three.js loads by dynamic import() after the hero paints.
import './styles/scene.css';
import { initScene } from './scene/boot';
initScene();

// --- UI MOTION (phase 5, ui agent) ---
import './styles/motion.css';
import { initActiveNav } from './ui/activeNav';
import { initCursor } from './ui/cursor';
import { initMagnetic } from './ui/magnetic';
import { initProgress } from './ui/progress';
import { initReveal } from './ui/reveal';
import { initTilt } from './ui/tilt';

initReveal(); // below-fold reveals; setup deferred to idle after load (hero entrance is CSS-only)
initProgress();
initActiveNav();
initCursor();
initMagnetic();
initTilt();

// --- HARDENING (phase 6, hardening agent) ---
