import type { ViewStyle } from 'react-native';

// Two elevation levels at most per screen (UI_UX_GUIDE §4).
export const shadows = {
  card: {
    shadowColor: '#252525',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  sheet: {
    shadowColor: '#252525',
    shadowOpacity: 0.1,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -4 },
    elevation: 8,
  },
} satisfies Record<string, ViewStyle>;
