import React, { useEffect, useRef, useMemo } from 'react';
import { View, StyleSheet, Animated, Dimensions, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../constants/theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface ParticleProps {
  delay: number;
  size: number;
  startX: number;
  startY: number;
  duration: number;
}

const Particle: React.FC<ParticleProps> = React.memo(({ delay, size, startX, startY, duration }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animate = () => {
      opacity.setValue(0);
      translateY.setValue(0);
      translateX.setValue(0);

      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.sequence([
            Animated.timing(opacity, {
              toValue: 0.6,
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
            toValue: -SCREEN_HEIGHT * 0.5,
            duration: duration,
            useNativeDriver: true,
          }),
          Animated.timing(translateX, {
            toValue: (Math.random() - 0.5) * 100,
            duration: duration,
            useNativeDriver: true,
          }),
        ]),
      ]).start(() => animate());
    };

    animate();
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
          transform: [{ translateY }, { translateX }],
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
  showParticles = true 
}) => {
  const particles = useMemo(() => {
    if (!showParticles || Platform.OS === 'web') return [];
    return Array.from({ length: 15 }, (_, i) => ({
      id: i,
      delay: Math.random() * 5000,
      size: Math.random() * 4 + 2,
      startX: Math.random() * SCREEN_WIDTH,
      startY: SCREEN_HEIGHT * 0.7 + Math.random() * SCREEN_HEIGHT * 0.3,
      duration: 8000 + Math.random() * 4000,
    }));
  }, [showParticles]);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[COLORS.gradientStart, COLORS.gradientMiddle, COLORS.gradientEnd]}
        locations={[0, 0.5, 1]}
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
    backgroundColor: COLORS.accent,
  },
});

export default GradientBackground;
