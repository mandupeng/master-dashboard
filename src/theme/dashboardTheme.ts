import { extendTheme, type ThemeConfig } from '@chakra-ui/react';
import { PALETTE } from '../constants/themeTokens';

const FONT_STACK =
  '"Pretendard Variable", Pretendard, "Inter", "Apple SD Gothic Neo", "Noto Sans KR", -apple-system, BlinkMacSystemFont, sans-serif';

const config: ThemeConfig = {
  initialColorMode: 'dark',
  useSystemColorMode: false,
};

/**
 * Swiss 8pt Modular Grid Design System (SeniorCare architecture + Linear/Notion dark-first palette)
 */
export const dashboardTheme = extendTheme({
  config,
  fonts: {
    heading: FONT_STACK,
    body: FONT_STACK,
  },
  semanticTokens: {
    colors: {
      'dash.canvas': { default: PALETTE.light.canvas, _dark: PALETTE.dark.canvas },
      'dash.surface': { default: PALETTE.light.surface, _dark: PALETTE.dark.surface },
      'dash.subtle': { default: PALETTE.light.surfaceSubtle, _dark: PALETTE.dark.surfaceSubtle },
      'dash.elevated': { default: PALETTE.light.surfaceElevated, _dark: PALETTE.dark.surfaceElevated },
      'dash.border': { default: PALETTE.light.border, _dark: PALETTE.dark.border },
      'dash.borderStrong': { default: PALETTE.light.borderStrong, _dark: PALETTE.dark.borderStrong },
      'dash.ink': { default: PALETTE.light.ink, _dark: PALETTE.dark.ink },
      'dash.muted': { default: PALETTE.light.inkMuted, _dark: PALETTE.dark.inkMuted },
      'dash.accent': { default: PALETTE.light.accent, _dark: PALETTE.dark.accent },
      'dash.accentHover': { default: PALETTE.light.accentHover, _dark: PALETTE.dark.accentHover },
      'dash.accentSoft': { default: PALETTE.light.accentSoft, _dark: PALETTE.dark.accentSoft },
      'dash.ok': { default: PALETTE.light.ok, _dark: PALETTE.dark.ok },
      'dash.okSoft': { default: PALETTE.light.okSoft, _dark: PALETTE.dark.okSoft },
      'dash.warn': { default: PALETTE.light.warn, _dark: PALETTE.dark.warn },
      'dash.warnSoft': { default: PALETTE.light.warnSoft, _dark: PALETTE.dark.warnSoft },
      'dash.bad': { default: PALETTE.light.bad, _dark: PALETTE.dark.bad },
      'dash.badSoft': { default: PALETTE.light.badSoft, _dark: PALETTE.dark.badSoft },
    },
    shadows: {
      'dash.card': { default: PALETTE.light.shadowCard, _dark: PALETTE.dark.shadowCard },
    },
  },
  styles: {
    global: {
      'html, body': {
        bg: 'dash.canvas',
        color: 'dash.ink',
        fontFamily: FONT_STACK,
        fontSize: '15px',
        lineHeight: 1.5,
        WebkitFontSmoothing: 'antialiased',
        MozOsxFontSmoothing: 'grayscale',
        WebkitTapHighlightColor: 'transparent',
        wordBreak: 'keep-all',
        overflowX: 'hidden',
        fontVariantNumeric: 'tabular-nums',
      },
      '*, *::before, *::after': {
        boxSizing: 'border-box',
      },
      'input[type="date"]': {
        minWidth: 0,
        maxWidth: '100%',
        width: '100%',
      },
      'form, fieldset': {
        minWidth: 0,
      },
    },
  },
  components: {
    Heading: {
      baseStyle: {
        letterSpacing: '-0.02em',
        color: 'dash.ink',
        fontWeight: '800',
      },
    },
    Button: {
      baseStyle: {
        fontWeight: '600',
        borderRadius: '10px',
        letterSpacing: '-0.01em',
        transitionProperty: 'transform, background-color, border-color, opacity',
        transitionDuration: '140ms',
        _active: { transform: 'scale(0.985)' },
      },
      variants: {
        dashPrimary: {
          bg: 'dash.accent',
          color: '#FFFFFF',
          _hover: { bg: 'dash.accentHover', _disabled: { bg: 'dash.accent' } },
        },
        dashOutline: {
          bg: 'dash.surface',
          color: 'dash.ink',
          borderWidth: '1px',
          borderColor: 'dash.border',
          _hover: { bg: 'dash.subtle' },
        },
        dashDanger: {
          bg: 'dash.surface',
          color: 'dash.bad',
          borderWidth: '1px',
          borderColor: 'dash.border',
          _hover: { bg: 'dash.badSoft', borderColor: 'dash.bad' },
        },
      },
    },
    Input: {
      defaultProps: { variant: 'outline' },
      variants: {
        outline: {
          field: {
            bg: 'dash.surface',
            borderColor: 'dash.border',
            borderRadius: '10px',
            minH: '42px',
            minW: 0,
            w: '100%',
            maxW: '100%',
            fontSize: '14.5px',
            _hover: { borderColor: 'dash.borderStrong' },
            _focusVisible: {
              borderColor: 'dash.accent',
              boxShadow: '0 0 0 1px var(--chakra-colors-dash-accent)',
            },
          },
        },
      },
    },
    Select: {
      defaultProps: { variant: 'outline' },
      variants: {
        outline: {
          field: {
            bg: 'dash.surface',
            borderColor: 'dash.border',
            borderRadius: '10px',
            minH: '42px',
            minW: 0,
            w: '100%',
            maxW: '100%',
            fontSize: '14.5px',
            _hover: { borderColor: 'dash.borderStrong' },
            _focusVisible: {
              borderColor: 'dash.accent',
              boxShadow: '0 0 0 1px var(--chakra-colors-dash-accent)',
            },
          },
        },
      },
    },
    Textarea: {
      defaultProps: { variant: 'outline' },
      variants: {
        outline: {
          bg: 'dash.surface',
          borderColor: 'dash.border',
          borderRadius: '10px',
          fontSize: '14.5px',
          _hover: { borderColor: 'dash.borderStrong' },
          _focusVisible: {
            borderColor: 'dash.accent',
            boxShadow: '0 0 0 1px var(--chakra-colors-dash-accent)',
          },
        },
      },
    },
    Modal: {
      baseStyle: {
        overlay: { bg: 'blackAlpha.700', backdropFilter: 'blur(4px)' },
        dialog: {
          bg: 'dash.surface',
          borderWidth: '1px',
          borderColor: 'dash.border',
          borderRadius: '16px',
          color: 'dash.ink',
        },
      },
    },
  },
});
