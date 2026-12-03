export const COLORS = {
  // Base canvas
  canvasBg: '#F6F3EC',
  surfaceTintOverlay: 'rgba(241, 243, 255, 0.4)',
  surface: '#f9f9ff',
  surfaceBright: '#f9f9ff',
  surfaceDim: '#d4daea',
  surfaceContainerLowest: '#ffffff',
  surfaceContainerLow: '#f1f3ff',
  surfaceContainer: '#e8eefe',
  surfaceContainerHigh: '#e3e8f9',
  surfaceContainerHighest: '#dde2f3',
  surfaceVariant: '#dde2f3',
  surfaceTint: '#3f5c9e',

  // Primary ink & container
  primary: '#0d3273',
  primaryContainer: '#2b4a8b',
  primaryContainerPressed: '#223B6F',
  primaryContainerDarker: '#1C325F',
  onPrimary: '#ffffff',
  onPrimaryContainer: '#a2bcff',
  primaryFixed: '#d9e2ff',
  primaryFixedDim: '#b0c6ff',
  onPrimaryFixed: '#001945',
  onPrimaryFixedVariant: '#244485',

  // Secondary
  secondary: '#585f6c',
  onSecondary: '#ffffff',
  secondaryContainer: '#dce2f3',
  onSecondaryContainer: '#5e6573',
  secondaryFixed: '#dce2f3',
  secondaryFixedDim: '#c0c6d7',
  onSecondaryFixed: '#151c28',
  onSecondaryFixedVariant: '#404754',

  // Tertiary (warm brass / gold accents)
  tertiary: '#6a5e2a',
  onTertiary: '#ffffff',
  tertiaryContainer: '#bbab6f',
  onTertiaryContainer: '#4a3f0e',
  tertiaryFixed: '#f4e2a2',
  tertiaryFixedDim: '#d7c688',
  onTertiaryFixed: '#221b00',
  onTertiaryFixedVariant: '#514615',

  // Error / Margin
  error: '#ba1a1a',
  onError: '#ffffff',
  errorContainer: '#ffdad6',
  onErrorContainer: '#93000a',

  // Neutrals & Text
  background: '#f9f9ff',
  onBackground: '#161c27',
  onSurface: '#161c27',
  onSurfaceVariant: '#444650',
  outline: '#747781',
  outlineVariant: '#c4c6d2',
  inverseSurface: '#2a303d',
  inverseOnSurface: '#ecf0ff',
  inversePrimary: '#b0c6ff',

  // Domain-specific tones
  cameraViewport: '#15181E',
  optimalGreen: '#2F6B4F',
  inkBlue: '#1F3A8A',
  inkBlack: '#1E2430',
  paperRuledBg: '#FAFAF8',
  paperPlainBg: '#FFFDF8',
  paperGridBg: '#F8FAF9',
  marginRed: '#E05252',
  ruledBlue: '#BBD2EC',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  gutterMobile: 12,
  md: 16,
  lg: 20,
  marginMobile: 20,
  xl: 24,
};

export const RADII = {
  sm: 4,
  md: 8,
  btn: 10,
  lg: 12,
  xl: 16,
  full: 9999,
};

export const FONTS = {
  regular: 'PublicSans_400Regular',
  medium: 'PublicSans_500Medium',
  semiBold: 'PublicSans_600SemiBold',
  bold: 'PublicSans_700Bold',
  kalamRegular: 'Kalam_400Regular',
  kalamBold: 'Kalam_700Bold',
  patrickHand: 'PatrickHand_400Regular',
  caveat: 'Caveat_600SemiBold',
};

export const TYPOGRAPHY = {
  displayLg: {
    fontFamily: FONTS.bold,
    fontSize: 30,
    lineHeight: 38,
    letterSpacing: -0.6,
  },
  displayLgMobile: {
    fontFamily: FONTS.bold,
    fontSize: 26,
    lineHeight: 34,
    letterSpacing: -0.26,
  },
  headlineMd: {
    fontFamily: FONTS.semiBold,
    fontSize: 22,
    lineHeight: 30,
    letterSpacing: -0.22,
  },
  headlineSm: {
    fontFamily: FONTS.semiBold,
    fontSize: 18,
    lineHeight: 26,
    letterSpacing: 0,
  },
  labelLg: {
    fontFamily: FONTS.semiBold,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: 0.16,
  },
  bodyLg: {
    fontFamily: FONTS.regular,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0,
  },
  bodyMd: {
    fontFamily: FONTS.regular,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0,
  },
  labelMd: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.28,
  },
  bodySm: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.14,
  },
  labelSm: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.28,
  },
  caption: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.28,
  },
};

export const SHADOWS = {
  card: {
    shadowColor: '#161c27',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  header: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  bottomDock: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 8,
  },
  tabBar: {
    shadowColor: '#1e2430',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 8,
  },
  viewport: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.24,
    shadowRadius: 20,
    elevation: 10,
  },
};
