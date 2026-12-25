/**
 * Frontend Single Source of Truth for Light (Swiss Warm Stone) and Dark (Linear Obsidian) design tokens.
 * Referenced exclusively by dashboardTheme.ts semanticTokens so light/dark never drift.
 */
export const PALETTE = {
  light: {
    canvas: '#F8F7F4',
    surface: '#FFFFFF',
    surfaceSubtle: '#F2F0EB',
    surfaceElevated: '#FFFFFF',
    border: '#E5E2DA',
    borderStrong: '#D2CEC4',
    ink: '#14213D',
    inkMuted: '#5C6676',
    accent: '#4F46E5',
    accentHover: '#4338CA',
    accentSoft: '#EEEDFD',
    ok: '#15803D',
    okSoft: '#E8F6ED',
    warn: '#C25E00',
    warnSoft: '#FEF3E6',
    bad: '#DC2626',
    badSoft: '#FDECEC',
    shadowCard: '0 1px 2px rgba(20, 33, 61, 0.04), 0 6px 20px rgba(20, 33, 61, 0.04)',
  },
  dark: {
    canvas: '#0F0F11',
    surface: '#17171A',
    surfaceSubtle: '#1E1E22',
    surfaceElevated: '#222228',
    border: '#2A2A30',
    borderStrong: '#3A3A44',
    ink: '#ECECEE',
    inkMuted: '#8B8B94',
    accent: '#8B86FF',
    accentHover: '#7771FA',
    accentSoft: '#25234A',
    ok: '#4ADE80',
    okSoft: '#14281C',
    warn: '#FBBF24',
    warnSoft: '#2D2411',
    bad: '#F87171',
    badSoft: '#2F1717',
    shadowCard: 'none',
  },
} as const;

export const LAYOUT = {
  SIDEBAR_WIDTH: '240px',
  MOBILE_TABBAR_HEIGHT: '64px',
  MAX_CONTENT_WIDTH: '1160px',
} as const;
