/** Teaching section. Source: docs/DESIGN.md › Teaching. */

export interface Programme {
  title: string;
  /** Short facts shown as tags, exactly as given in the spec. */
  facts: string[];
  /** Delivery partner, when there is one. */
  via?: string;
}

export const teaching = {
  heading: 'I teach builders.',
  body: 'I design and deliver hands-on programmes in LLMs, agentic AI and Claude, for students, working professionals and corporate teams.',
  programmes: [
    {
      title: 'Claude AI for Work & Productivity',
      facts: ['8 sessions', '12 hours', 'Non-technical'],
      via: 'Inspizone',
    },
    {
      title: 'Building with Claude & Claude Code',
      facts: ['15 sessions', '30 hours', 'Technical and API-focused'],
      via: 'Inspizone',
    },
    {
      title: 'AIDLC: AI-Driven Development Life Cycle',
      facts: ['20 hours', 'Online', 'From Claude to Claude Code'],
    },
    {
      title: 'Corporate Claude AI enablement',
      facts: ['20 hours', 'For managers and team leads'],
    },
  ] satisfies Programme[],
  viaPrefix: 'via',
  cta: { label: 'Book a training programme', href: '#contact', contactType: 'Training' },
  // TODO(rahul): Open item 3 — students trained / hours taught, only if you confirm the figures.
} as const;
