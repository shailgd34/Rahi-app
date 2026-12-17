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
  textPrimary: '#111827',
  textSecondary: '#374151',
  textMuted: '#4B5563',
  border: '#D1D5DB',
  divider: '#E5E7EB',
  borderSubtle: '#E5E7EB',
} as const;

export const DARK_TOKENS = {
  darkCanvas: '#0F172A',
  darkSurface: '#1E293B',
  darkSurfaceAlt: '#172554',
  darkTextPrimary: '#F8FAFC',
  darkTextSecondary: '#94A3B8',
  darkBorder: '#334155',
} as const;

export const SEMANTIC_STATUS = {
  success: '#15803D',
  warning: '#D97706',
  error: '#DC2626',
} as const;

export const FONT_FAMILIES = {
  heading: {
    name: 'Manrope',
    cssVar: 'var(--rahi-font-heading)',
    weights: '500, 600, 700, 800',
    role: 'Headings, Display & Section Titles',
  },
  body: {
    name: 'General Sans',
    cssVar: 'var(--rahi-font-body)',
    weights: '400, 500, 600, 700',
    role: 'Body Copy, Labels, Controls & Captions',
  },
  devanagari: {
    name: 'Noto Sans Devanagari',
    cssVar: 'var(--rahi-font-devanagari)',
    weights: '400–700',
    role: 'Hindi Fallback',
  },
} as const;

export const TYPOGRAPHY_SCALE = [
  { name: 'Display', className: 'type-display', size: '32px', lineHeight: '40px', weight: '800', font: 'Manrope' },
  { name: 'Page Heading (H1)', className: 'type-h1', size: '28px', lineHeight: '36px', weight: '700', font: 'Manrope' },
  { name: 'Section Heading (H2)', className: 'type-h2', size: '22px', lineHeight: '30px', weight: '700', font: 'Manrope' },
  { name: 'Component Title', className: 'type-title', size: '18px', lineHeight: '26px', weight: '700', font: 'Manrope' },
  { name: 'Body Text', className: 'type-body', size: '16px', lineHeight: '24px', weight: '400', font: 'General Sans' },
  { name: 'Input Label', className: 'type-label', size: '15px', lineHeight: '22px', weight: '500', font: 'General Sans' },
  { name: 'Helper Text', className: 'type-helper', size: '14px', lineHeight: '20px', weight: '400', font: 'General Sans' },
  { name: 'Caption', className: 'type-caption', size: '14px', lineHeight: '20px', weight: '500', font: 'General Sans' },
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
