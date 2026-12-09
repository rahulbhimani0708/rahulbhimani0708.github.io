/**
 * Work grid + project detail overlays (#work/<slug>).
 * Source: docs/DESIGN.md › Work (projects). A link appears only when its URL is real.
 * Detail fields (problem / approach) render only when filled in; nothing here is invented.
 */

export type ProjectCategory = 'AI Agents' | 'LLMs' | 'Quantum' | 'Products';

export interface ProjectLink {
  label: string;
  href: string;
}

export interface ProjectMedia {
  /** Path under public/, e.g. /projects/09az/01.webp */
  src: string;
  alt: string;
  kind: 'image' | 'video';
}

export interface Project {
  slug: string;
  title: string;
  category: ProjectCategory;
  /** One-line outcome shown on the card and as "Outcome" in the overlay. */
  outcome: string;
  stack: string[];
  /** Up to two links; only real URLs. */
  links: ProjectLink[];
  problem?: string;
  approach?: string;
  /** 1–3 screenshots or a short loop video. */
  media: ProjectMedia[];
}

export const filters: Array<'All' | ProjectCategory> = ['All', 'AI Agents', 'LLMs', 'Quantum', 'Products'];

export const workCopy = {
  heading: 'Selected work',
  filterLabel: 'Filter projects by category',
  openLabel: 'Open project',
  overlay: {
    back: 'Back to work',
    problem: 'Problem',
    approach: 'Approach',
    stack: 'Stack',
    outcome: 'Outcome',
    links: 'Links',
  },
} as const;

export const projects: Project[] = [
  {
    slug: '09az',
    title: '09AZ',
    category: 'Products',
    outcome: 'AI question papers for schools and coaching centres',
    stack: [], // TODO(rahul): stack tags for 09AZ.
    links: [], // TODO(rahul): Open item 4 — real URL for the 09AZ product site.
    // TODO(rahul): problem, approach, and 1–3 screenshots in public/projects/09az/.
    media: [],
  },
  {
    slug: 'pqvault-prime',
    title: 'PQVault Prime',
    category: 'Quantum',
    outcome: 'Post-quantum file and key vault, Rust core',
    stack: ['Rust', 'Post-quantum cryptography'],
    links: [], // TODO(rahul): Open item 4 — real URL for a PQVault demo.
    approach: 'A file and key vault engine built on several post-quantum cryptography methods; Rust core, web showcase.',
    // TODO(rahul): problem, and screenshots in public/projects/pqvault-prime/.
    media: [],
  },
  {
    slug: 'quantum-circuit-compilation',
    title: 'Quantum circuit compilation (Kaggle)',
    category: 'Quantum',
    outcome: 'Google Quantum AI competition entry',
    stack: [], // TODO(rahul): stack tags (e.g. confirm whether Qiskit / OpenQASM were used here).
    links: [{ label: 'Kaggle profile', href: 'https://kaggle.com/rahulbhimani' }],
    approach: 'Entry to the Google Quantum AI — Verifiable Quantum Circuit Compilation competition on Kaggle.',
    // TODO(rahul): problem, and screenshots in public/projects/quantum-circuit-compilation/.
    media: [],
  },
  {
    slug: 'agentic-ai-platform',
    title: 'Agentic AI platform',
    category: 'AI Agents',
    outcome: 'Multi-agent system with shared memory and reasoning traces',
    stack: [], // TODO(rahul): stack tags.
    links: [], // TODO(rahul): Open item 4 — public GitHub repo URL, if any.
    // TODO(rahul): problem, approach, screenshots.
    media: [],
  },
  {
    slug: 'education-llms',
    title: 'Fine-tuned LLMs for education',
    category: 'LLMs',
    outcome: 'CBSE/NCERT AI tutor using LoRA + RAG',
    stack: ['LoRA', 'RAG'], // TODO(rahul): add base model / framework tags.
    links: [], // TODO(rahul): Open item 4 — public GitHub repo URL, if any.
    // TODO(rahul): problem, approach, screenshots.
    media: [],
  },
  {
    slug: 'knowledge-graph-chatbot',
    title: 'Knowledge-graph chatbot',
    category: 'LLMs',
    outcome: 'RAG + knowledge graph for explainable answers',
    stack: ['RAG', 'Knowledge graph'], // TODO(rahul): add framework / database tags.
    links: [], // TODO(rahul): Open item 4 — public GitHub repo URL, if any.
    // TODO(rahul): problem, approach, screenshots.
    media: [],
  },
  {
    slug: 'raspberry-pi-erp',
    title: 'AI-powered ERP on Raspberry Pi',
    category: 'Products',
    outcome: 'Forecasting, billing and AI assistant at the edge',
    stack: ['Raspberry Pi'], // TODO(rahul): add stack tags.
    links: [], // TODO(rahul): Open item 4 — public GitHub repo URL, if any.
    // TODO(rahul): problem, approach, screenshots.
    media: [],
  },
];
