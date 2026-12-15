/** Pass levels offered when booking. Edit the text here to change what the popup shows. */
export interface PassTier {
  id: 'Normal Pass' | 'Premium Pass';
  label: string;
  tagline: string;
  benefits: string[];
}

export const PASS_TIERS: PassTier[] = [
  {
    id: 'Normal Pass',
    label: 'Normal',
    tagline: 'Standard entry',
    benefits: ['Free entry with your QR pass', 'Main gate entry', 'General seating area'],
  },
  {
    id: 'Premium Pass',
    label: 'Premium',
    tagline: 'Priority experience',
    benefits: ['Everything in Normal', 'Priority fast-lane gate', 'Reserved seating near the stage'],
  },
];

/** The booking function stores the chosen level as the pass's seat zone; show it as the pass type. */
export const tierLabel = (value?: string | null): string =>
  value && /premium/i.test(value) ? 'Premium Pass' : 'Normal Pass';
