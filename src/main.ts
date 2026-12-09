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

// --- UI MOTION (phase 5, ui agent) ---

// --- HARDENING (phase 6, hardening agent) ---
