import React, { useEffect, useRef, useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  Animated,
  Dimensions,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/contexts/AuthContext';
import { GradientBackground } from '../src/components/GradientBackground';
import { PremiumButton } from '../src/components/PremiumButton';
import { GlassCard } from '../src/components/GlassCard';
import { COLORS, SPACING, FONTS, BORDER_RADIUS } from '../src/constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const APP_LOGO = 'https://customer-assets.emergentagent.com/job_e02b9589-9e1e-4a2d-bc03-21e1fc5f1b28/artifacts/qnqw0tos_F7A1B863-9E53-41FA-BC87-B622D901A324.jpeg';

export default function IndexScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, isLoading, isAuthenticated, login, processSessionId } = useAuth();
  const [isProcessingAuth, setIsProcessingAuth] = useState(false);
  const hasProcessedSession = useRef(false);

  // Animations
  const logoScale = useRef(new Animated.Value(0.8)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentTranslateY = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    // Entrance animation sequence
    Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(contentOpacity, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(contentTranslateY, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, []);

  // Handle OAuth callback
  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const hash = window.location.hash;
      if (hash.includes('session_id=') && !hasProcessedSession.current) {
        hasProcessedSession.current = true;
        const sessionId = hash.split('session_id=')[1]?.split('&')[0];
        if (sessionId) {
          setIsProcessingAuth(true);
          processSessionId(sessionId).then((success) => {
            window.history.replaceState(null, '', window.location.pathname);
            setIsProcessingAuth(false);
            if (success) {
              router.replace('/chat');
            }
          });
        }
      }
    }
  }, [processSessionId, router]);

  // Redirect authenticated users
  useEffect(() => {
    if (!isLoading && !isProcessingAuth && isAuthenticated) {
      router.replace('/chat');
    }
  }, [isLoading, isProcessingAuth, isAuthenticated, router]);

  const handleLogin = useCallback(() => {
    login();
  }, [login]);

  const handleTryWithoutAccount = useCallback(() => {
    router.push('/chat');
  }, [router]);

  if (isLoading || isProcessingAuth) {
    return (
      <GradientBackground showParticles={false}>
        <View style={styles.loadingContainer}>
          <Image source={{ uri: APP_LOGO }} style={styles.loadingLogo} />
          <ActivityIndicator size="large" color={COLORS.accent} style={styles.loader} />
          <Text style={styles.loadingText}>
            {isProcessingAuth ? 'Signing you in...' : 'Loading...'}
          </Text>
        </View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground showParticles={true}>
      <View style={[styles.container, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 20 }]}>
        {/* Logo Section */}
        <Animated.View 
          style={[
            styles.logoSection,
            {
              opacity: logoOpacity,
              transform: [{ scale: logoScale }],
            }
          ]}
        >
          <View style={styles.logoContainer}>
            <Image source={{ uri: APP_LOGO }} style={styles.logo} />
          </View>
          <Text style={styles.title}>Av Moin AI</Text>
          <Text style={styles.subtitle}>Your intelligent assistant is ready to help</Text>
        </Animated.View>

        {/* Features Section */}
        <Animated.View 
          style={[
            styles.featuresSection,
            {
              opacity: contentOpacity,
              transform: [{ translateY: contentTranslateY }],
            }
          ]}
        >
          <View style={styles.featuresGrid}>
            <FeatureItem icon="chatbubbles" label="AI Chat" />
            <FeatureItem icon="mic" label="Voice" />
            <FeatureItem icon="image" label="Generate" />
            <FeatureItem icon="camera" label="Analyze" />
          </View>
        </Animated.View>

        {/* Buttons Section */}
        <Animated.View 
          style={[
            styles.buttonsSection,
            {
              opacity: contentOpacity,
              transform: [{ translateY: contentTranslateY }],
            }
          ]}
        >
          <PremiumButton
            title="Continue with Google"
            icon="logo-google"
            onPress={handleLogin}
            variant="primary"
            size="large"
            style={styles.primaryButton}
          />
          <PremiumButton
            title="Try without account"
            onPress={handleTryWithoutAccount}
            variant="secondary"
            size="large"
            style={styles.secondaryButton}
          />
        </Animated.View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Powered by AI</Text>
        </View>
      </View>
    </GradientBackground>
  );
}

const FeatureItem: React.FC<{ icon: keyof typeof Ionicons.glyphMap; label: string }> = ({ icon, label }) => (
  <View style={styles.featureItem}>
    <View style={styles.featureIconContainer}>
      <Ionicons name={icon} size={22} color={COLORS.accent} />
    </View>
    <Text style={styles.featureLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingLogo: {
    width: 80,
    height: 80,
    borderRadius: 20,
  },
  loader: {
    marginTop: SPACING.lg,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: FONTS.sizes.md,
    marginTop: SPACING.md,
  },
  logoSection: {
    alignItems: 'center',
    marginTop: SPACING.xxl,
  },
  logoContainer: {
    width: 110,
    height: 110,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: COLORS.glassBg,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    marginBottom: SPACING.lg,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontSize: FONTS.sizes.title,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  featuresSection: {
    flex: 1,
    justifyContent: 'center',
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SPACING.md,
  },
  featureItem: {
    alignItems: 'center',
    width: (SCREEN_WIDTH - SPACING.lg * 2 - SPACING.md * 3) / 4,
    minWidth: 70,
    maxWidth: 80,
  },
  featureIconContainer: {
    width: 52,
    height: 52,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.glassBg,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  featureLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  buttonsSection: {
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  primaryButton: {
    width: '100%',
  },
  secondaryButton: {
    width: '100%',
  },
  footer: {
    alignItems: 'center',
  },
  footerText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
  },
});
