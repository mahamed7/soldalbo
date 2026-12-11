// NativeWind (Tailwind for React Native). The colours, fonts and radii mirror src/theme/*,
// so a screen styled with className looks the same as one styled with the theme objects.
/** @type {import('tailwindcss').Config} */
module.exports = {
  // The app is configured for a fixed light interface. Class mode permits Expo's
  // web appearance bridge to apply that scheme without NativeWind's media-mode error.
  darkMode: 'class',
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#F47B35', pressed: '#DB6421', text: '#B84E14', soft: '#FEF1E9' },
        ink: { DEFAULT: '#252525', secondary: '#6B6B6B', muted: '#9A9A9A' },
        background: '#FAFAF8',
        surface: '#FFFFFF',
        line: '#ECEAE6',
        success: { DEFAULT: '#1F9D61', soft: '#E8F6EF', text: '#14774A' },
        danger: { DEFAULT: '#E5484D', soft: '#FDECEC', text: '#C4262C' },
        warning: { DEFAULT: '#D98B00', soft: '#FFF5E0', text: '#8A5300' },
        info: { DEFAULT: '#2F6FED', soft: '#EAF1FE', text: '#1F56C9' },
      },
      // Named font-poppins-* so they never collide with Tailwind's font-bold/font-semibold
      // weight classes: a fontWeight on top of a custom font can render wrongly on Android.
      fontFamily: {
        poppins: ['Poppins_400Regular'],
        'poppins-medium': ['Poppins_500Medium'],
        'poppins-semibold': ['Poppins_600SemiBold'],
        'poppins-bold': ['Poppins_700Bold'],
      },
      borderRadius: { sm: '8px', md: '12px', lg: '16px', xl: '24px' },
    },
  },
  plugins: [],
};
