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
  /** Roles for JSON-LD `jobTitle` — the three roles from the hero eyebrow. */
  jobTitles: ['Head of AI, Aillegent', 'Quantum AI Engineer', 'AI Instructor'],
  worksFor: { name: 'Aillegent', url: 'https://aillegent.com' },
} as const;

export const meta = {
  title: 'Rahul Bhimani — Head of AI at Aillegent · Quantum AI Engineer · AI Instructor',
  // The hero sub-line prefixed with the name (~145 characters).
  description:
    'Rahul Bhimani: agentic AI, LLM engineering and quantum computing, shipped as real products at Aillegent and taught to the next wave of builders.',
  // TODO(rahul): Open item 8 — custom domain, or keep rahulbhimani0708.github.io?
  // If the domain changes, also update public/robots.txt, public/sitemap.xml and the redirect stubs.
  url: 'https://rahulbhimani0708.github.io/',
  siteName: 'Rahul Bhimani',
  // British spelling is used throughout the copy.
  locale: 'en_GB',
  // public/og-image.png: particle name render + roles, captured from the dev scene (?capture=og). Re-capture if the name/roles change.
  ogImage: {
    path: 'og-image.png',
    width: 1200,
    height: 630,
    alt: 'Rahul Bhimani — Head of AI at Aillegent, Quantum AI Engineer, AI Instructor — written in particles.',
  },
} as const;

/** Accessibility strings used by templates. */
export const a11y = {
  /** Appended (visually hidden) to links that open in a new tab. */
  newTab: '(opens in a new tab)',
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

/** Small interface labels used by UI motion (custom cursor). */
export const ui = {
  /** Shown inside the cursor ring over project cards and linked quantum tiles. */
  cursorView: 'View',
} as const;

export const footer = {
  /** Rendered as "© <year> Rahul Bhimani · Built with three.js"; the year is set by script. */
  owner: 'Rahul Bhimani',
  builtWith: 'Built with three.js',
  reduceMotion: 'Reduce motion',
  reduceMotionOn: 'Reduce motion', // same label; state is conveyed by aria-pressed
} as const;

/* ------------------------------------------------------------------ */
/* Sections — copy from docs/DESIGN.md › Positioning and content.       */
/* ------------------------------------------------------------------ */

export const hero = {
  eyebrow: 'Head of AI, Aillegent · Quantum AI Engineer · AI Instructor',
  headline: 'I build AI that reasons — and the quantum-safe systems it runs on.',
  sub: 'Agentic AI, LLM engineering and quantum computing, shipped as real products at Aillegent and taught to the next wave of builders.',
  // Order and main action ("See the work") per docs/DESIGN.md › Hero and Information architecture.
  primary: { label: 'See the work', href: '#work' },
  secondary: { label: 'Start a project', href: '#contact' },
  status: 'Open to AI engineering and training engagements',
  /** Small label under the pulsing scroll cue at the bottom of the hero (decorative). */
  scrollCue: 'Scroll',
  // TODO(rahul): Open item 7 — add a portrait here or in Contact, or keep the site fully abstract?
  // TODO(rahul): Open item 3 — stat chips (years in AI, projects shipped, IBM jobs run) only once confirmed.
  stats: [] as Array<{ value: string; label: string }>,
} as const;

export interface Testimonial {
  quote: string;
  name: string;
  company: string;
}

export const aillegent = {
  heading: 'Aillegent — where the research ships.',
  /** Body is split so "Aillegent" can link to aillegent.com. */
  body: {
    before: 'Co-founder and Head of AI at ',
    linkText: 'Aillegent',
    after: '. I lead the AI architecture behind our products and client builds, and run Aillegent AI Labs, our research arm.',
  },
  cards: [
    { title: 'AI Labs', body: 'Applied research in agentic AI, self-improving models and quantum ML.' },
    { title: '09AZ', body: 'AI question-paper generation for schools and coaching centres.' },
    { title: 'Client engineering', body: 'Custom AI agents, LLM apps and automation for businesses.' },
  ],
  link: { label: 'Visit aillegent.com →', href: 'https://aillegent.com' },
  // TODO(rahul): Open item 5 — 2–3 client quotes with name and company. The block stays hidden while empty.
  testimonials: [] as Testimonial[],
  // TODO(rahul): Open item 1 — keep SkillSync.ai (LinkedIn still lists you as founder), or drop it for Aillegent?
  // TODO(rahul): Open item 2 — compact "Path" strip (freelance AI 2020–24, NexGen EduTech, CTO role, Aillegent), or leave to LinkedIn?
} as const;

export interface QuantumTile {
  title: string;
  body: string;
  /** Opens a real destination: a project overlay or an external page. */
  link?: { label: string; href: string };
}

export const quantum = {
  heading: 'Quantum, hands-on.',
  body: 'I design and run quantum circuits on real IBM quantum hardware with Qiskit and OpenQASM, and work on the security side of the quantum shift.',
  tiles: [
    {
      title: 'Circuits on IBM hardware',
      body: 'Qiskit and OpenQASM circuits validated on real devices, not only simulators.',
    },
    {
      title: 'Google Quantum AI — Verifiable Quantum Circuit Compilation',
      body: 'Competition entry on Kaggle.',
      link: { label: 'Open project', href: '#work/quantum-circuit-compilation' },
    },
    {
      title: 'PQVault Prime',
      body: 'A file and key vault engine built on several post-quantum cryptography methods; Rust core, web showcase.',
      link: { label: 'Open project', href: '#work/pqvault-prime' },
    },
    {
      title: 'Low-cost QKD research',
      body: 'Working toward quantum key distribution over 50+ km at a fraction of commercial cost.',
    },
  ] satisfies QuantumTile[],
} as const;

export const capabilities = {
  heading: 'Capabilities',
  groups: [
    {
      title: 'AI & LLMs',
      tags: ['PyTorch', 'Hugging Face', 'LoRA/QLoRA', 'DPO', 'SFT', 'RAG', 'Vision-language models'],
    },
    {
      title: 'Agents',
      tags: ['Claude Agent SDK', 'Claude Code', 'LangGraph', 'CrewAI', 'AutoGen', 'MCP'],
    },
    {
      title: 'Quantum',
      tags: ['Qiskit', 'OpenQASM', 'IBM Quantum', 'Post-quantum cryptography', 'QKD'],
    },
    {
      title: 'Shipping',
      tags: ['Python', 'Rust', 'TypeScript', 'FastAPI', 'Flask', 'React', 'Supabase', 'Docker', 'AWS', 'GCP'],
    },
  ],
} as const;

export const contact = {
  heading: 'Have something hard to build?',
  body: "Tell me what you're working on. I reply within 24 hours.",
  directHeading: 'Or reach me directly',
  direct: [
    { label: 'Email', href: `mailto:${person.email}`, text: person.email },
    { label: 'LinkedIn', href: person.links.linkedin, text: 'LinkedIn' },
    { label: 'GitHub', href: person.links.github, text: 'GitHub' },
    { label: 'Kaggle', href: person.links.kaggle, text: 'Kaggle' },
  ],
  form: {
    label: 'Contact form',
    fields: {
      name: 'Name',
      email: 'Email',
      organisation: 'Organisation',
      organisationHint: 'optional',
      type: 'Type',
      typePlaceholder: 'Choose one',
      message: 'Message',
    },
    types: ['AI engineering', 'Training', 'Quantum / security', 'Partnership', 'Other'],
    submit: 'Send message',
    sending: 'Sending…',
    success: "Thanks — your message is on its way. I'll reply within 24 hours.",
    error: 'Something went wrong sending that. Please email me directly instead.',
    notConfigured: 'The form is not connected yet. Please email me directly for now.',
    subject: 'New message from rahulbhimani0708.github.io',
  },
} as const;
