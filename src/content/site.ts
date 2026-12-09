/**
 * Site-wide copy: identity, navigation, section labels, footer.
 * Source of truth: docs/DESIGN.md. Do not add claims that are not in the spec.
 */

export type SectionId = 'top' | 'aillegent' | 'quantum' | 'work' | 'teaching' | 'stack' | 'contact';

export interface SectionMeta {
  id: SectionId;
  /** Section number shown in the eyebrow, e.g. "02". */
  num: string;
  /** Eyebrow label, e.g. "AILLEGENT" (rendered as "02 / AILLEGENT"). */
  label: string;
  /** Accent token used by this section (one accent per section). */
  accent: 'signal' | 'quantum' | 'heat';
}

export const person = {
  name: 'Rahul Bhimani',
  initials: 'RB',
  // TODO(rahul): Open item 6 — keep this Gmail address or switch to the Zoho business address?
  email: 'rahulbhimani367@gmail.com',
  links: {
    linkedin: 'https://www.linkedin.com/in/rahul-bhimani-926828284/',
    github: 'https://github.com/rahulbhimani0708',
    kaggle: 'https://kaggle.com/rahulbhimani',
    aillegent: 'https://aillegent.com',
  },
} as const;

export const meta = {
  title: 'Rahul Bhimani — Head of AI at Aillegent · Quantum AI Engineer · AI Instructor',
  // Drawn from the hero sub-line (~150 characters).
  description:
    'Agentic AI, LLM engineering and quantum computing, shipped as real products at Aillegent and taught to the next wave of builders.',
  // TODO(rahul): Open item 8 — custom domain, or keep rahulbhimani0708.github.io?
  url: 'https://rahulbhimani0708.github.io/',
} as const;

export const sections: SectionMeta[] = [
  { id: 'top', num: '01', label: 'Intro', accent: 'signal' },
  { id: 'aillegent', num: '02', label: 'Aillegent', accent: 'signal' },
  { id: 'quantum', num: '03', label: 'Quantum', accent: 'quantum' },
  { id: 'work', num: '04', label: 'Work', accent: 'signal' },
  { id: 'teaching', num: '05', label: 'Teaching', accent: 'signal' },
  { id: 'stack', num: '06', label: 'Capabilities', accent: 'signal' },
  { id: 'contact', num: '07', label: 'Contact', accent: 'heat' },
];

export const nav = {
  logoLabel: 'Rahul Bhimani — back to top',
  links: [
    { label: 'Aillegent', href: '#aillegent' },
    { label: 'Quantum', href: '#quantum' },
    { label: 'Work', href: '#work' },
    { label: 'Teaching', href: '#teaching' },
    { label: 'Contact', href: '#contact' },
  ],
  cta: { label: "Let's talk", href: '#contact' },
  menuOpen: 'Menu',
  menuClose: 'Close',
  skipLink: 'Skip to content',
} as const;

export const footer = {
  /** Rendered as "© <year> Rahul Bhimani · Built with three.js"; the year is set by script. */
  owner: 'Rahul Bhimani',
  builtWith: 'Built with three.js',
  reduceMotion: 'Reduce motion',
  reduceMotionOn: 'Motion reduced',
} as const;
