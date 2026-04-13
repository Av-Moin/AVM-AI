import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing, Image } from 'react-native';
import { COLORS } from '../constants/theme';

const APP_LOGO = 'https://customer-assets.emergentagent.com/job_e02b9589-9e1e-4a2d-bc03-21e1fc5f1b28/artifacts/qnqw0tos_F7A1B863-9E53-41FA-BC87-B622D901A324.jpeg';

interface AnimatedLogoProps {
  size?: number;
  showRings?: boolean;
  showGlow?: boolean;
}

export const AnimatedLogo: React.FC<AnimatedLogoProps> = ({ 
  size = 120, 
  showRings = true,
  showGlow = true 
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0.3)).current;
  const orbitAnim = useRef(new Animated.Value(0)).current;
  const ring1Opacity = useRef(new Animated.Value(0.3)).current;
  const ring2Opacity = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    // Orbit animation
    Animated.loop(
      Animated.timing(orbitAnim, {
        toValue: 1,
        duration: 5000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Glow animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 0.8,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0.3,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Ring pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(ring1Opacity, {
          toValue: 0.6,
          duration: 2500,
          useNativeDriver: true,
        }),
        Animated.timing(ring1Opacity, {
          toValue: 0.2,
          duration: 2500,
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.delay(500),
        Animated.timing(ring2Opacity, {
          toValue: 0.7,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(ring2Opacity, {
          toValue: 0.3,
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

  const ringSize = size * 1.7;
  const outerRingSize = size * 2.1;

  return (
    <View style={[styles.container, { width: outerRingSize + 20, height: outerRingSize + 20 }]}>
      {showRings && (
        <>
          {/* Outer ring */}
          <Animated.View
            style={[
              styles.ring,
              {
                width: outerRingSize,
                height: outerRingSize,
                borderRadius: outerRingSize / 2,
                opacity: ring1Opacity,
                transform: [{ scale: pulseAnim }],
              },
            ]}
          />
          {/* Inner ring */}
          <Animated.View
            style={[
              styles.ring,
              styles.innerRing,
              {
                width: ringSize,
                height: ringSize,
                borderRadius: ringSize / 2,
                opacity: ring2Opacity,
              },
            ]}
          />
        </>
      )}
      
      {/* Glow effect */}
      {showGlow && (
        <Animated.View
          style={[
            styles.glow,
            {
              width: size + 40,
              height: size + 40,
              borderRadius: (size + 40) / 2,
              opacity: glowAnim,
            },
          ]}
        />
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
            width: size * 1.4,
            height: size * 0.5,
            transform: [{ rotate: orbitRotate }],
          },
        ]}
      >
        <View style={styles.orbitDot}>
          <View style={styles.orbitDotInner} />
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  ring: {
    position: 'absolute',
    backgroundColor: COLORS.tealRing,
  },
  innerRing: {
    backgroundColor: COLORS.tealRingDark,
  },
  glow: {
    position: 'absolute',
    backgroundColor: COLORS.primaryGlow,
  },
  logoContainer: {
    overflow: 'hidden',
    backgroundColor: COLORS.backgroundDark,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
    borderWidth: 2,
    borderColor: 'rgba(0, 212, 255, 0.2)',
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
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: 'rgba(0, 212, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  orbitDotInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },
});

export default AnimatedLogo;
