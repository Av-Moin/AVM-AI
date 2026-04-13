import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { useRouter } from 'expo-router';
import { GradientBackground } from '../src/components/GradientBackground';
import { AnimatedLogo } from '../src/components/AnimatedLogo';
import { COLORS, FONTS, SPACING } from '../src/constants/theme';

export default function SplashScreen() {
  const router = useRouter();
  
  // Animations
  const logoScale = useRef(new Animated.Value(0.8)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const footerOpacity = useRef(new Animated.Value(0)).current;
  const screenOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Entrance animation sequence
    Animated.sequence([
      // Logo fade in and scale
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 800,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
      ]),
      // Text fade in
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      // Footer fade in
      Animated.timing(footerOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();

    // Navigate after delay with fade out
    const timer = setTimeout(() => {
      Animated.timing(screenOpacity, {
        toValue: 0,
        duration: 500,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }).start(() => {
        router.replace('/home');
      });
    }, 3500);

    return () => clearTimeout(timer);
  }, []);

  return (
    <Animated.View style={[styles.animatedContainer, { opacity: screenOpacity }]}>
      <GradientBackground showParticles={true}>
        <View style={styles.container}>
          {/* Logo Section */}
          <View style={styles.logoSection}>
            <Animated.View
              style={{
                opacity: logoOpacity,
                transform: [{ scale: logoScale }],
              }}
            >
              <AnimatedLogo size={130} showRings={true} showGlow={true} />
            </Animated.View>
            
            <Animated.Text style={[styles.appName, { opacity: textOpacity }]}>
              AVMAI
            </Animated.Text>
            <Animated.Text style={[styles.tagline, { opacity: textOpacity }]}>
              Your Intelligent Assistant
            </Animated.Text>
          </View>

          {/* Footer */}
          <Animated.View style={[styles.footer, { opacity: footerOpacity }]}>
            <Text style={styles.footerLabel}>CEO Av Moin & Developer</Text>
            <Text style={styles.footerName}>Moin Hamdani</Text>
          </Animated.View>
        </View>
      </GradientBackground>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  animatedContainer: {
    flex: 1,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoSection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  appName: {
    fontSize: FONTS.sizes.title,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: SPACING.xl,
    letterSpacing: 2,
  },
  tagline: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  footer: {
    paddingBottom: SPACING.xxl + 20,
    alignItems: 'center',
  },
  footerLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  footerName: {
    fontSize: FONTS.sizes.lg,
    color: COLORS.textCyan,
    fontWeight: '600',
  },
});
