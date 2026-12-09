/**
 * Boot. Phases 1–2: fonts, styles, nav, footer, work filter, project overlay, contact form.
 * Later phases add Lenis + GSAP (phase 4), the three.js stage via dynamic import (phase 3) and UI motion (phase 5).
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

initNav();
initPrefs();
initWorkFilter();
initOverlay();
initForm();
