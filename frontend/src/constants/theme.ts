// Av Moin AI Premium Theme Constants
export const COLORS = {
  // Primary colors
  primary: '#15343F',
  primaryDark: '#0A1A20',
  primaryLight: '#1E4654',
  
  // Accent colors
  accent: '#00D4FF',
  accentLight: '#4DE8FF',
  accentDark: '#00A3C4',
  accentGlow: 'rgba(0, 212, 255, 0.3)',
  
  // Gradient colors
  gradientStart: '#0A1A20',
  gradientMiddle: '#15343F',
  gradientEnd: '#1E4654',
  
  // Text colors
  textPrimary: '#FFFFFF',
  textSecondary: 'rgba(255, 255, 255, 0.7)',
  textMuted: 'rgba(255, 255, 255, 0.4)',
  
  // Glass effect
  glassBg: 'rgba(255, 255, 255, 0.08)',
  glassBorder: 'rgba(255, 255, 255, 0.12)',
  glassHighlight: 'rgba(255, 255, 255, 0.15)',
  
  // Status colors
  success: '#00E676',
  error: '#FF5252',
  warning: '#FFB74D',
  info: '#64B5F6',
  
  // Chat bubbles
  userBubble: 'rgba(0, 212, 255, 0.15)',
  userBubbleBorder: 'rgba(0, 212, 255, 0.25)',
  aiBubble: 'rgba(255, 255, 255, 0.08)',
  aiBubbleBorder: 'rgba(255, 255, 255, 0.12)',
  
  // Input
  inputBg: 'rgba(255, 255, 255, 0.06)',
  inputBorder: 'rgba(255, 255, 255, 0.1)',
  inputFocusBorder: 'rgba(0, 212, 255, 0.5)',
  
  // Overlay
  overlay: 'rgba(0, 0, 0, 0.5)',
  modalBg: 'rgba(21, 52, 63, 0.95)',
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
  regular: 'System',
  medium: 'System',
  bold: 'System',
  sizes: {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 22,
    xxl: 28,
    title: 34,
  },
};

export const BORDER_RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  full: 9999,
};

export const SHADOWS = {
  small: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  large: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  glow: {
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
};
