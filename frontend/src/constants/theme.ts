// AVM AI Premium Theme
export const COLORS = {
  // Background
  background: '#0A1929',
  backgroundDark: '#061220',
  backgroundLight: '#0F2438',
  backgroundGlass: 'rgba(15, 36, 56, 0.85)',
  
  // Primary/Accent
  primary: '#00D4FF',
  primaryLight: '#4DE8FF',
  primaryDark: '#00A3C4',
  primaryGlow: 'rgba(0, 212, 255, 0.4)',
  
  // Teal rings
  tealRing: '#1A4D5C',
  tealRingLight: '#2A6070',
  tealRingDark: '#0D3040',
  
  // Text
  textPrimary: '#FFFFFF',
  textSecondary: 'rgba(255, 255, 255, 0.7)',
  textMuted: 'rgba(255, 255, 255, 0.4)',
  textCyan: '#00D4FF',
  
  // Glass cards
  cardBg: 'rgba(20, 40, 55, 0.7)',
  cardBorder: 'rgba(0, 212, 255, 0.12)',
  cardBorderHighlight: 'rgba(0, 212, 255, 0.35)',
  
  // Input
  inputBg: 'rgba(20, 40, 55, 0.9)',
  inputBorder: 'rgba(0, 212, 255, 0.15)',
  inputFocus: 'rgba(0, 212, 255, 0.4)',
  
  // Status
  success: '#00E676',
  error: '#FF5252',
  warning: '#FFB74D',
  
  // Chat bubbles
  userBubble: 'rgba(0, 212, 255, 0.18)',
  userBubbleBorder: 'rgba(0, 212, 255, 0.35)',
  aiBubble: 'rgba(20, 40, 55, 0.85)',
  aiBubbleBorder: 'rgba(255, 255, 255, 0.08)',
  
  // Overlay
  overlay: 'rgba(6, 18, 32, 0.92)',
  drawerBg: 'rgba(10, 25, 41, 0.98)',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const FONTS = {
  sizes: {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 22,
    xxl: 28,
    title: 34,
    large: 48,
  },
};

export const BORDER_RADIUS = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  xxl: 32,
  full: 9999,
};

export const SHADOWS = {
  small: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  glow: {
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 8,
  },
};

// Voice options
export const VOICE_OPTIONS = [
  { id: 'alloy', name: 'Alloy', gender: 'neutral', description: 'Balanced & natural' },
  { id: 'echo', name: 'Echo', gender: 'male', description: 'Deep & resonant' },
  { id: 'fable', name: 'Fable', gender: 'male', description: 'Warm & expressive' },
  { id: 'onyx', name: 'Onyx', gender: 'male', description: 'Deep & authoritative' },
  { id: 'nova', name: 'Nova', gender: 'female', description: 'Warm & friendly' },
  { id: 'shimmer', name: 'Shimmer', gender: 'female', description: 'Clear & expressive' },
];
