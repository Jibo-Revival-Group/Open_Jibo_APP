// ── palettes ───────────────────────────────────────────────────────────────────
// Light and dark share the exact same keys so any `colors.X` lookup is valid in
// both themes. Components read the active palette through `useTheme()` /
// `useThemedStyles()` (see ./ThemeContext).

export const lightColors = {
  jiboCyan: '#29D9F0',
  jiboCyanDeep: '#0EBED6',
  jiboCyanSoft: '#C7F4FB',
  jiboCyanWash: '#EBFAFD',

  bg: '#FBFBFC',
  surface: '#FFFFFF',
  surface2: '#F4F5F7',

  ink: '#0E1116',
  ink2: '#2A2F38',
  ink3: '#5C636E',
  ink4: '#8A929E',

  line: '#E7E9EE',
  line2: '#EFF1F4',

  danger: '#FF4D4D',
  dangerWash: '#FFF0F0',
  success: '#27AE60',
  successWash: '#E8F9F0',

  // Legacy aliases preserved so any downstream import keeps compiling.
  jiboBlue: '#29D9F0',
  accentBlue: '#0EBED6',
  lightBlue: '#C7F4FB',
  charlotte: '#C7F4FB',
  steel: '#5C636E',
  pearl: '#EFF1F4',
  lightGrey: '#E7E9EE',
  orange: '#FF883C',
  orangeDark: '#DC6011',
  raspberry: '#F13675',
  yellow: '#FDC657',
  grass: '#83DE30',
  grassAlt: '#95E046',
  firecracker: '#FA4617',
  black: '#000000',
  white: '#FFFFFF',
};

export type Palette = typeof lightColors;

export const darkColors: Palette = {
  jiboCyan: '#2FD8EF',
  jiboCyanDeep: '#3FE0F4',
  jiboCyanSoft: '#1E5A66',
  jiboCyanWash: '#11313A',

  bg: '#0C0E12',
  surface: '#16191F',
  surface2: '#21252D',

  ink: '#F2F4F7',
  ink2: '#D7DBE2',
  ink3: '#A2A9B4',
  ink4: '#727A86',

  line: '#2A2F38',
  line2: '#21252D',

  danger: '#FF6B6B',
  dangerWash: '#3A1A1D',
  success: '#34D17F',
  successWash: '#10271C',

  // Legacy aliases mirror the same roles as in light mode.
  jiboBlue: '#2FD8EF',
  accentBlue: '#3FE0F4',
  lightBlue: '#1E5A66',
  charlotte: '#1E5A66',
  steel: '#A2A9B4',
  pearl: '#21252D',
  lightGrey: '#2A2F38',
  orange: '#FF9A52',
  orangeDark: '#DC6011',
  raspberry: '#F35088',
  yellow: '#FDC657',
  grass: '#8FE34A',
  grassAlt: '#95E046',
  firecracker: '#FF5A30',
  black: '#000000',
  white: '#FFFFFF',
};

// Default export kept pointing at the light palette as a static fallback for any
// non-component (module-scope) usage. Inside React components prefer the hooks.
export const colors = lightColors;

export const radius = {
  btn: 28,
  card: 24,
  pill: 999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};
