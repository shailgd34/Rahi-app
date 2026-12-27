export const BRAND_COLORS = {
  royalSapphire: '#1E3A8A',
  electricCyan: '#06B6D4',
  amberGold: '#F59E0B',
} as const;

export const LIGHT_TOKENS = {
  bgCanvas: '#F5F6F8',
  bgCard: '#FFFFFF',
  bgSurface: '#EBEEF3',
  bgSurfaceAlt: '#EFF6FF',
  textPrimary: '#0F172A',
  textBody: '#334155',
  textSecondary: '#475569',
  textMuted: '#64748B',
  border: '#D1D5DB',
  divider: '#E5E7EB',
  borderSubtle: '#E5E7EB',
} as const;

export const DARK_TOKENS = {
  darkCanvas: '#0F172A',
  darkSurface: '#1E293B',
  darkSurfaceAlt: '#172554',
  darkTextPrimary: '#F8FAFC',
  darkTextSecondary: '#CBD5E1',
  darkBorder: '#334155',
} as const;

export const SEMANTIC_STATUS = {
  success: '#15803D',
  warning: '#B45309',
  error: '#DC2626',
} as const;

export const FONT_FAMILIES = {
  heading: {
    name: 'Plus Jakarta Sans',
    cssVar: 'var(--rahi-font-heading)',
    weights: '400, 500, 600, 700',
    role: 'Headings, Display & Section Titles',
  },
  body: {
    name: 'Plus Jakarta Sans',
    cssVar: 'var(--rahi-font-body)',
    weights: '400, 500, 600, 700',
    role: 'Body Copy, Descriptions, Labels, Buttons & Captions',
  },
  devanagari: {
    name: 'Noto Sans Devanagari',
    cssVar: 'var(--rahi-font-devanagari)',
    weights: '400–700',
    role: 'Hindi, Marathi & Regional Script Support',
  },
} as const;

export const TYPOGRAPHY_SCALE = [
  { name: 'Page Heading (H1)', className: 'type-h1', size: '24px', lineHeight: '32px', weight: '700', font: 'Plus Jakarta Sans' },
  { name: 'Section Heading (H2)', className: 'type-h2', size: '20px', lineHeight: '28px', weight: '600', font: 'Plus Jakarta Sans' },
  { name: 'Card Title', className: 'type-title', size: '16px', lineHeight: '24px', weight: '600', font: 'Plus Jakarta Sans' },
  { name: 'Body Text', className: 'type-body', size: '16px', lineHeight: '24px', weight: '400', font: 'Plus Jakarta Sans' },
  { name: 'Description', className: 'type-desc', size: '15px', lineHeight: '22px', weight: '400', font: 'Plus Jakarta Sans' },
  { name: 'Input Label', className: 'type-label', size: '15px', lineHeight: '22px', weight: '500', font: 'Plus Jakarta Sans' },
  { name: 'Helper Text', className: 'type-helper', size: '14px', lineHeight: '21px', weight: '400', font: 'Plus Jakarta Sans' },
  { name: 'Caption', className: 'type-caption', size: '13.5px', lineHeight: '19px', weight: '500', font: 'Plus Jakarta Sans' },
] as const;

export const SPACING_SCALE = [4, 8, 12, 16, 20, 24, 32, 40, 48] as const;

export const RADII_TOKENS = {
  control: '8px',
  badge: '12px',
  card: '16px',
  sheet: '20px',
  pill: '999px',
} as const;

export const ICON_SIZES = {
  sm: '16px',
  md: '20px',
  lg: '24px',
} as const;

export const MOTION_TOKENS = {
  micro: { ms: 150, label: 'Micro-interaction (120–180ms)' },
  standard: { ms: 240, label: 'Standard transition (200–300ms)' },
  sheet: { ms: 340, label: 'Bottom sheet (300–400ms)' },
  splash: { ms: 1700, label: 'Brand splash (1.5–2.0s)' },
} as const;
