import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../constants/theme';

export const TypingIndicator: React.FC = () => {
  const dot1Scale = useRef(new Animated.Value(0.5)).current;
  const dot2Scale = useRef(new Animated.Value(0.5)).current;
  const dot3Scale = useRef(new Animated.Value(0.5)).current;
  const dot1Opacity = useRef(new Animated.Value(0.3)).current;
  const dot2Opacity = useRef(new Animated.Value(0.3)).current;
  const dot3Opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animateDot = (scale: Animated.Value, opacity: Animated.Value, delay: number) => {
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.parallel([
            Animated.timing(scale, { toValue: 1, duration: 350, easing: Easing.out(Easing.ease), useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 1, duration: 350, useNativeDriver: true }),
          ]),
          Animated.parallel([
            Animated.timing(scale, { toValue: 0.5, duration: 350, easing: Easing.in(Easing.ease), useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0.3, duration: 350, useNativeDriver: true }),
          ]),
        ])
      );
    };

    const a1 = animateDot(dot1Scale, dot1Opacity, 0);
    const a2 = animateDot(dot2Scale, dot2Opacity, 200);
    const a3 = animateDot(dot3Scale, dot3Opacity, 400);
    a1.start();
    a2.start();
    a3.start();

    return () => { a1.stop(); a2.stop(); a3.stop(); };
  }, []);

  return (
    <View style={styles.wrapper}>
      <View style={styles.container}>
        <Animated.View style={[styles.dot, { opacity: dot1Opacity, transform: [{ scale: dot1Scale }] }]} />
        <Animated.View style={[styles.dot, { opacity: dot2Opacity, transform: [{ scale: dot2Scale }] }]} />
        <Animated.View style={[styles.dot, { opacity: dot3Opacity, transform: [{ scale: dot3Scale }] }]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    alignItems: 'flex-start',
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.aiBubble,
    borderWidth: 1,
    borderColor: COLORS.aiBubbleBorder,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
    borderBottomLeftRadius: SPACING.xs,
    ...SHADOWS.small,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
    marginHorizontal: 4,
  },
});

export default TypingIndicator;
