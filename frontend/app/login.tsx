import React, { useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useAuth } from '../src/contexts/AuthContext';
import { GradientBackground } from '../src/components/GradientBackground';
import { AnimatedLogo } from '../src/components/AnimatedLogo';
import { COLORS, SPACING, FONTS, BORDER_RADIUS } from '../src/constants/theme';

const APP_LOGO = 'https://customer-assets.emergentagent.com/job_e02b9589-9e1e-4a2d-bc03-21e1fc5f1b28/artifacts/qnqw0tos_F7A1B863-9E53-41FA-BC87-B622D901A324.jpeg';

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const { login, isAuthenticated, isLoading, processSessionId } = useAuth();

  // Handle session_id from OAuth callback
  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const hash = window.location.hash;
      if (hash.includes('session_id=')) {
        const sessionId = hash.split('session_id=')[1]?.split('&')[0];
        if (sessionId) {
          processSessionId(sessionId).then((success) => {
            if (success) {
              // Clean URL hash
              window.history.replaceState(null, '', window.location.pathname);
              router.replace('/home');
            }
          });
        }
      }
    }
  }, []);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      router.replace('/home');
    }
  }, [isAuthenticated, isLoading]);

  const handleGoogleLogin = useCallback(() => {
    login();
  }, [login]);

  const handleAppleLogin = useCallback(async () => {
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });
      
      // Process Apple credential - for now handle with the auth flow
      // The identity token can be exchanged with the backend
      if (credential.identityToken) {
        console.log('Apple Sign-In successful');
        // Navigate to home after successful Apple sign in
        router.replace('/home');
      }
    } catch (e) {
      const error = e as any;
      if (error.code === 'ERR_REQUEST_CANCELED') {
        // User canceled
        console.log('Apple Sign-In canceled');
      } else {
        console.error('Apple Sign-In error:', e);
        // Fall back to Google login on platforms that don't support Apple Sign-In
        handleGoogleLogin();
      }
    }
  }, [router, handleGoogleLogin]);

  if (isLoading) {
    return (
      <GradientBackground showParticles={false}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground showParticles={true}>
      <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom + SPACING.xl }]}>
        {/* Top Section - Logo & Branding */}
        <View style={styles.topSection}>
          <AnimatedLogo size={110} showRings={true} showGlow={true} />
          <Text style={styles.appName}>AVMAI</Text>
          <Text style={styles.tagline}>Your Intelligent Assistant</Text>
        </View>

        {/* Middle Section - Features */}
        <View style={styles.featuresSection}>
          <View style={styles.featureRow}>
            <View style={styles.featureIcon}>
              <Ionicons name="chatbubbles" size={20} color={COLORS.primary} />
            </View>
            <Text style={styles.featureText}>AI-Powered Conversations</Text>
          </View>
          <View style={styles.featureRow}>
            <View style={styles.featureIcon}>
              <Ionicons name="image" size={20} color={COLORS.primary} />
            </View>
            <Text style={styles.featureText}>Image Generation & Analysis</Text>
          </View>
          <View style={styles.featureRow}>
            <View style={styles.featureIcon}>
              <Ionicons name="mic" size={20} color={COLORS.primary} />
            </View>
            <Text style={styles.featureText}>Voice Chat & Commands</Text>
          </View>
        </View>

        {/* Bottom Section - Auth Buttons */}
        <View style={styles.authSection}>
          {/* Continue with Google */}
          <TouchableOpacity
            style={styles.googleButton}
            onPress={handleGoogleLogin}
            activeOpacity={0.8}
          >
            <View style={styles.googleIconContainer}>
              <Text style={styles.googleIcon}>G</Text>
            </View>
            <Text style={styles.googleButtonText}>Continue with Google</Text>
          </TouchableOpacity>

          {/* Continue with Apple */}
          {Platform.OS === 'ios' ? (
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
              buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
              cornerRadius={BORDER_RADIUS.xxl}
              style={styles.appleButtonNative}
              onPress={handleAppleLogin}
            />
          ) : (
            <TouchableOpacity
              style={styles.appleButton}
              onPress={handleAppleLogin}
              activeOpacity={0.8}
            >
              <Ionicons name="logo-apple" size={22} color="#000" />
              <Text style={styles.appleButtonText}>Continue with Apple</Text>
            </TouchableOpacity>
          )}

          <Text style={styles.termsText}>
            By continuing, you agree to our Terms of Service and Privacy Policy
          </Text>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerLabel}>Powered by AVM GPT 7.2</Text>
        </View>
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Top Section
  topSection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 200,
  },
  appName: {
    fontSize: 36,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: SPACING.xl,
    letterSpacing: 3,
  },
  tagline: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },

  // Features Section
  featuresSection: {
    width: '100%',
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 212, 255, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  featureText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },

  // Auth Section
  authSection: {
    width: '100%',
    alignItems: 'center',
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    width: '100%',
    height: 54,
    borderRadius: BORDER_RADIUS.xxl,
    marginBottom: SPACING.md,
  },
  googleIconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  googleIcon: {
    fontSize: 20,
    fontWeight: '700',
    color: '#4285F4',
  },
  googleButtonText: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '600',
    color: '#1F1F1F',
  },
  appleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    width: '100%',
    height: 54,
    borderRadius: BORDER_RADIUS.xxl,
    marginBottom: SPACING.lg,
  },
  appleButtonNative: {
    width: '100%',
    height: 54,
    marginBottom: SPACING.lg,
  },
  appleButtonText: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '600',
    color: '#1F1F1F',
    marginLeft: SPACING.sm,
  },
  termsText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 16,
  },

  // Footer
  footer: {
    marginTop: SPACING.md,
    alignItems: 'center',
  },
  footerLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
  },
});
