import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Image, Dimensions } from 'react-native';
import { COLORS, FONTS, SPACING } from '../constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const APP_LOGO = 'https://customer-assets.emergentagent.com/job_e02b9589-9e1e-4a2d-bc03-21e1fc5f1b28/artifacts/qnqw0tos_F7A1B863-9E53-41FA-BC87-B622D901A324.jpeg';

interface AnimatedLogoProps {
  size?: number;
  showRings?: boolean;
}

export const AnimatedLogo: React.FC<AnimatedLogoProps> = ({ size = 120, showRings = true }) => {
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const orbitAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Orbit animation for the dot
    Animated.loop(
      Animated.timing(orbitAnim, {
        toValue: 1,
        duration: 4000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    // Pulse animation for rings
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const orbitRotate = orbitAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const ringSize = size * 1.8;
  const outerRingSize = size * 2.2;

  return (
    <View style={[styles.container, { width: outerRingSize, height: outerRingSize }]}>
      {showRings && (
        <>
          {/* Outer ring */}
          <Animated.View
            style={[
              styles.outerRing,
              {
                width: outerRingSize,
                height: outerRingSize,
                borderRadius: outerRingSize / 2,
                transform: [{ scale: pulseAnim }],
              },
            ]}
          />
          {/* Inner ring */}
          <View
            style={[
              styles.innerRing,
              {
                width: ringSize,
                height: ringSize,
                borderRadius: ringSize / 2,
              },
            ]}
          />
        </>
      )}
      {/* Logo container */}
      <View style={[styles.logoContainer, { width: size, height: size, borderRadius: size / 4 }]}>
        <Image source={{ uri: APP_LOGO }} style={styles.logo} resizeMode="cover" />
      </View>
      {/* Orbiting dot */}
      <Animated.View
        style={[
          styles.orbitContainer,
          {
            width: size * 1.3,
            height: size * 0.4,
            transform: [{ rotate: orbitRotate }],
          },
        ]}
      >
        <View style={styles.orbitDot} />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  outerRing: {
    position: 'absolute',
    backgroundColor: COLORS.tealRing,
    opacity: 0.3,
  },
  innerRing: {
    position: 'absolute',
    backgroundColor: COLORS.tealRingDark,
    opacity: 0.6,
  },
  logoContainer: {
    overflow: 'hidden',
    backgroundColor: COLORS.backgroundDark,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  orbitContainer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'flex-end',
    zIndex: 3,
  },
  orbitDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 8,
  },
});

export default AnimatedLogo;
