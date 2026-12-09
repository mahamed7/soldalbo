import type { TextStyle } from 'react-native';

// Poppins font family names, as loaded in app/_layout.tsx.
export const fonts = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
} as const;

// Tokens from docs/UI_UX_GUIDE.md §3.
export const typography = {
  display: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 36 },
  h1: { fontFamily: fonts.semibold, fontSize: 24, lineHeight: 32 },
  h2: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 28 },
  h3: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 24 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  bodyMedium: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22 },
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
  button: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24 },
  price: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24 },
} satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;

// Respect system font scaling up to 1.3x (UI_UX_GUIDE §3).
export const MAX_FONT_SCALE = 1.3;
