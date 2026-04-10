import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { COLORS, BORDER_RADIUS, SHADOWS } from '../constants/theme';

interface GlassCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  highlight?: boolean;
  noPadding?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({ 
  children, 
  style,
  highlight = false,
  noPadding = false,
}) => {
  return (
    <View 
      style={[
        styles.container, 
        highlight && styles.highlight,
        noPadding && styles.noPadding,
        style
      ]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.glassBg,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    borderRadius: BORDER_RADIUS.lg,
    padding: 16,
    ...SHADOWS.small,
  },
  highlight: {
    borderColor: COLORS.accentGlow,
    backgroundColor: COLORS.glassHighlight,
  },
  noPadding: {
    padding: 0,
  },
});

export default GlassCard;
