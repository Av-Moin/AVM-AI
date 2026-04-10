import React, { useRef } from 'react';
import { 
  TouchableOpacity, 
  Text, 
  StyleSheet, 
  ViewStyle, 
  TextStyle,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS } from '../constants/theme';

interface PremiumButtonProps {
  title: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'small' | 'medium' | 'large';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const PremiumButton: React.FC<PremiumButtonProps> = ({
  title,
  onPress,
  icon,
  variant = 'primary',
  size = 'medium',
  loading = false,
  disabled = false,
  style,
  textStyle,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.96,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 3,
      useNativeDriver: true,
    }).start();
  };

  const sizeStyles = {
    small: { paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md },
    medium: { paddingVertical: SPACING.md, paddingHorizontal: SPACING.lg },
    large: { paddingVertical: SPACING.md + 4, paddingHorizontal: SPACING.xl },
  };

  const textSizes = {
    small: FONTS.sizes.sm,
    medium: FONTS.sizes.md,
    large: FONTS.sizes.lg,
  };

  const iconSizes = {
    small: 16,
    medium: 20,
    large: 24,
  };

  if (variant === 'primary') {
    return (
      <Animated.View style={[{ transform: [{ scale: scaleAnim }] }, style]}>
        <TouchableOpacity
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          disabled={disabled || loading}
          activeOpacity={0.9}
        >
          <LinearGradient
            colors={disabled ? ['#555', '#444'] : [COLORS.accent, COLORS.accentDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.primary, sizeStyles[size], disabled && styles.disabled]}
          >
            {loading ? (
              <ActivityIndicator color="#FFF" size="small" />
            ) : (
              <>
                {icon && <Ionicons name={icon} size={iconSizes[size]} color="#FFF" style={styles.icon} />}
                <Text style={[styles.primaryText, { fontSize: textSizes[size] }, textStyle]}>{title}</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    );
  }

  if (variant === 'secondary') {
    return (
      <Animated.View style={[{ transform: [{ scale: scaleAnim }] }, style]}>
        <TouchableOpacity
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          disabled={disabled || loading}
          activeOpacity={0.8}
          style={[styles.secondary, sizeStyles[size], disabled && styles.disabled]}
        >
          {loading ? (
            <ActivityIndicator color={COLORS.textSecondary} size="small" />
          ) : (
            <>
              {icon && <Ionicons name={icon} size={iconSizes[size]} color={COLORS.textSecondary} style={styles.icon} />}
              <Text style={[styles.secondaryText, { fontSize: textSizes[size] }, textStyle]}>{title}</Text>
            </>
          )}
        </TouchableOpacity>
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[{ transform: [{ scale: scaleAnim }] }, style]}>
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || loading}
        activeOpacity={0.7}
        style={[styles.ghost, sizeStyles[size]]}
      >
        {loading ? (
          <ActivityIndicator color={COLORS.textMuted} size="small" />
        ) : (
          <>
            {icon && <Ionicons name={icon} size={iconSizes[size]} color={COLORS.textMuted} style={styles.icon} />}
            <Text style={[styles.ghostText, { fontSize: textSizes[size] }, textStyle]}>{title}</Text>
          </>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  primary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BORDER_RADIUS.xl,
    ...SHADOWS.glow,
  },
  primaryText: {
    color: '#FFF',
    fontWeight: '600',
  },
  secondary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BORDER_RADIUS.xl,
    backgroundColor: COLORS.glassBg,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  secondaryText: {
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  ghost: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostText: {
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  icon: {
    marginRight: SPACING.sm,
  },
  disabled: {
    opacity: 0.5,
  },
});

export default PremiumButton;
