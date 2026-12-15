// Colour tokens from docs/UI_UX_GUIDE.md §2. Figma variable descriptions name these keys.
export const colors = {
  primary: '#F47B35',
  primaryPressed: '#DB6421',
  // Orange TEXT on light backgrounds (D-15: AA contrast). Buttons keep `primary`.
  primaryText: '#B84E14',
  primarySoft: '#FEF1E9',
  charcoal: '#252525',
  textSecondary: '#6B6B6B',
  textMuted: '#9A9A9A',
  background: '#FAFAF8',
  surface: '#FFFFFF',
  border: '#ECEAE6',
  // Track of a switch that is off: darker than border so it shows on white cards.
  switchOff: '#CFCBC4',
  white: '#FFFFFF',
  success: '#1F9D61',
  successSoft: '#E8F6EF',
  error: '#E5484D',
  errorSoft: '#FDECEC',
  warning: '#D98B00',
  warningSoft: '#FFF5E0',
  info: '#2F6FED',
  infoSoft: '#EAF1FE',
  violet: '#7A5AF8',
  violetSoft: '#F1EDFF',
  // Darker text shades for small text and badges: each passes 4.5:1 on its soft fill
  // (same idea as primaryText, D-15). Keep the plain colours for icons, borders and fills.
  successText: '#14774A',
  errorText: '#C4262C',
  warningText: '#8A5300',
  infoText: '#1F56C9',
  violetText: '#5A3DD8',
  // Scrim behind dialogs and sheets.
  overlay: 'rgba(37,37,37,0.5)',
} as const;

export type ColorName = keyof typeof colors;
