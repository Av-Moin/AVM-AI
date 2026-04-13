import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { COLORS, BORDER_RADIUS, SHADOWS } from '../constants/theme';

interface GlassCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  noPadding?: boolean;
  highlighted?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  style,
  noPadding = false,
  highlighted = false,
}) => {
  return (
    <View
      style={[
        styles.container,
        highlighted && styles.highlighted,
        noPadding && styles.noPadding,
        style,
      ]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: BORDER_RADIUS.lg,
    padding: 16,
    ...SHADOWS.small,
  },
  highlighted: {
    borderColor: COLORS.cardBorderHighlight,
  },
  noPadding: {
    padding: 0,
  },
});

export default GlassCard;
