export const DEFAULT_LOGO = 'https://placehold.co/200x200/png?text=Logo'; // Use your image link
export const CUSTOM_COLOR = '#0b7a55';

const PATTERNS = {
  none: [],
  grid: [
    ['linear-gradient(rgba(255,255,255,.13) 1px, transparent 1px)', '26px 26px'],
    ['linear-gradient(90deg, rgba(255,255,255,.13) 1px, transparent 1px)', '26px 26px'],
  ],
  dots: [['radial-gradient(rgba(255,255,255,.22) 1.6px, transparent 1.8px)', '20px 20px']],
  lines: [['repeating-linear-gradient(135deg, rgba(255,255,255,.08) 0 2px, transparent 2px 14px)', 'auto']],
  glow: [
    ['radial-gradient(circle at 88% 15%, rgba(255,255,255,.28), transparent 45%)', 'auto'],
    ['radial-gradient(circle at 5% 110%, rgba(255,255,255,.16), transparent 40%)', 'auto'],
  ],
};

// c1/c2 = header gradient, accent = button/progress, bg = page background
export const TEMPLATES = [
  { id: 'classic', name: 'Classic Green', category: 'Business', c1: '#0b7a55', c2: '#0b7a55', accent: '#0b7a55', bg: '#f0f1ef', pattern: 'none' },
  { id: 'custom', name: 'Custom', category: 'Custom', c1: '#0b7a55', c2: '#0b7a55', accent: '#0b7a55', bg: '#f0f1ef', pattern: 'none' },
  { id: 'market', name: 'Market Growth', category: 'Economics', c1: '#065f46', c2: '#059669', accent: '#059669', bg: '#ecf7f1', pattern: 'lines' },
  { id: 'ledger', name: 'Gold Ledger', category: 'Economics', c1: '#1b2a41', c2: '#324a6d', accent: '#1b2a41', bg: '#faf6ec', pattern: 'dots' },
  { id: 'lab', name: 'Lab Blue', category: 'Science', c1: '#1e3a8a', c2: '#2563eb', accent: '#2563eb', bg: '#eef3fc', pattern: 'dots' },
  { id: 'cosmos', name: 'Cosmos', category: 'Science', c1: '#312e81', c2: '#7c3aed', accent: '#6d28d9', bg: '#f1eefb', pattern: 'glow' },
  { id: 'graph', name: 'Graph Paper', category: 'Math', c1: '#0f766e', c2: '#0d9488', accent: '#0f766e', bg: '#eef7f6', pattern: 'grid' },
  { id: 'chalk', name: 'Chalkboard', category: 'Math', c1: '#1f2937', c2: '#374151', accent: '#374151', bg: '#eef0f2', pattern: 'grid' },
  { id: 'care', name: 'Care Teal', category: 'Health', c1: '#0e7490', c2: '#0891b2', accent: '#0e7490', bg: '#ecf7fa', pattern: 'glow' },
  { id: 'pulse', name: 'Pulse', category: 'Health', c1: '#be123c', c2: '#e11d48', accent: '#be123c', bg: '#fdf0f2', pattern: 'lines' },
  { id: 'campus', name: 'Campus', category: 'Education', c1: '#c2410c', c2: '#d97706', accent: '#c2410c', bg: '#fdf3ea', pattern: 'dots' },
  { id: 'circuit', name: 'Circuit', category: 'Technology', c1: '#0f172a', c2: '#1e40af', accent: '#1d4ed8', bg: '#eff1f6', pattern: 'grid' },
  { id: 'forest', name: 'Forest', category: 'Nature', c1: '#166534', c2: '#4d7c0f', accent: '#15803d', bg: '#f0f6ea', pattern: 'glow' },
];

export const CATEGORIES = ['All', ...new Set(TEMPLATES.map((t) => t.category))];

export const getTemplate = (id) => TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];

// Custom template: color + logo come from the owner's saved settings
export function resolveTemplate(id, custom) {
  const t = getTemplate(id);
  if (t.id !== 'custom') return t;
  const color = custom?.color || CUSTOM_COLOR;
  return {
    ...t,
    c1: color,
    c2: color,
    accent: color,
    bg: `color-mix(in srgb, ${color} 8%, #fff)`,
    logo: custom?.logo || DEFAULT_LOGO,
  };
}

export function heroStyle(t) {
  const layers = [...PATTERNS[t.pattern], [`linear-gradient(135deg, ${t.c1}, ${t.c2})`, 'auto']];
  return {
    backgroundImage: layers.map((l) => l[0]).join(', '),
    backgroundSize: layers.map((l) => l[1]).join(', '),
  };
}

export const themeVars = (t) => ({ '--t-accent': t.accent });