import React, { useEffect, useRef, useMemo } from 'react';
import { View, StyleSheet, Animated, Dimensions, Easing } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../constants/theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface ParticleProps {
  size: number;
  startX: number;
  startY: number;
  delay: number;
  duration: number;
}

const Particle: React.FC<ParticleProps> = React.memo(({ size, startX, startY, delay, duration }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const animate = () => {
      opacity.setValue(0);
      translateY.setValue(0);
      translateX.setValue(0);
      scale.setValue(0.5);

      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.sequence([
            Animated.timing(opacity, {
              toValue: 0.7,
              duration: duration * 0.3,
              useNativeDriver: true,
            }),
            Animated.timing(opacity, {
              toValue: 0,
              duration: duration * 0.7,
              useNativeDriver: true,
            }),
          ]),
          Animated.timing(translateY, {
            toValue: -SCREEN_HEIGHT * 0.4,
            duration: duration,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(translateX, {
            toValue: (Math.random() - 0.5) * 60,
            duration: duration,
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(scale, {
              toValue: 1.3,
              duration: duration * 0.5,
              useNativeDriver: true,
            }),
            Animated.timing(scale, {
              toValue: 0.3,
              duration: duration * 0.5,
              useNativeDriver: true,
            }),
          ]),
        ]),
      ]).start(() => animate());
    };

    animate();
    return () => {
      opacity.stopAnimation();
      translateY.stopAnimation();
      translateX.stopAnimation();
      scale.stopAnimation();
    };
  }, []);

  return (
    <Animated.View
      style={[
        styles.particle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          left: startX,
          top: startY,
          opacity,
          transform: [{ translateY }, { translateX }, { scale }],
        },
      ]}
    />
  );
});

interface GradientBackgroundProps {
  children: React.ReactNode;
  showParticles?: boolean;
}

export const GradientBackground: React.FC<GradientBackgroundProps> = ({
  children,
  showParticles = true,
}) => {
  const particles = useMemo(() => {
    if (!showParticles) return [];
    return Array.from({ length: 30 }, (_, i) => ({
      id: i,
      size: Math.random() * 5 + 2,
      startX: Math.random() * SCREEN_WIDTH,
      startY: SCREEN_HEIGHT * 0.5 + Math.random() * SCREEN_HEIGHT * 0.5,
      delay: Math.random() * 4000,
      duration: 6000 + Math.random() * 4000,
    }));
  }, [showParticles]);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#061220', '#0A1929', '#15343F']}
        locations={[0, 0.4, 1]}
        style={StyleSheet.absoluteFillObject}
      />
      {particles.map((p) => (
        <Particle key={p.id} {...p} />
      ))}
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  particle: {
    position: 'absolute',
    backgroundColor: COLORS.primary,
  },
});

export default GradientBackground;
