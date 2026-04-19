import React, { useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../src/contexts/AuthContext';
import { GradientBackground } from '../src/components/GradientBackground';
import { AnimatedLogo } from '../src/components/AnimatedLogo';
import { COLORS, SPACING, FONTS, BORDER_RADIUS } from '../src/constants/theme';

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { login, isAuthenticated, isLoading, processSessionId, updateUser } = useAuth();

  // Handle session_id from OAuth callback (web)
  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const hash = window.location.hash;
      if (hash.includes('session_id=')) {
        const sessionId = hash.split('session_id=')[1]?.split('&')[0];
        if (sessionId) {
          processSessionId(sessionId).then((success) => {
            if (success) {
              window.history.replaceState(null, '', window.location.pathname);
              router.replace('/home');
            }
          });
        }
      }
    }
  }, []);

  // Handle deep link callback (native)
  useEffect(() => {
    const handleUrl = async (event: { url: string }) => {
      const url = event.url;
      if (url && url.includes('session_id=')) {
        const sessionId = url.split('session_id=')[1]?.split('&')[0]?.split('#')[0];
        if (sessionId) {
          const success = await processSessionId(sessionId);
          if (success) {
            router.replace('/home');
          }
        }
      }
    };

    const subscription = Linking.addEventListener('url', handleUrl);

    // Check initial URL
    Linking.getInitialURL().then((url) => {
      if (url) handleUrl({ url });
    });

    return () => subscription?.remove();
  }, []);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      router.replace('/home');
    }
  }, [isAuthenticated, isLoading]);

  const handleGoogleLogin = useCallback(async () => {
    try {
      if (Platform.OS === 'web') {
        // Web: direct redirect
        login();
      } else {
        // Native: open in-app browser
        const authUrl = login() as string | undefined;
        if (authUrl) {
          const result = await WebBrowser.openAuthSessionAsync(
            authUrl,
            'avmoinai://'
          );
          
          if (result.type === 'success' && result.url) {
            // Extract session_id from the redirect URL
            const url = result.url;
            let sessionId = null;
            
            if (url.includes('session_id=')) {
              sessionId = url.split('session_id=')[1]?.split('&')[0]?.split('#')[0];
            } else if (url.includes('#session_id=')) {
              sessionId = url.split('#session_id=')[1]?.split('&')[0];
            }
            
            if (sessionId) {
              const success = await processSessionId(sessionId);
              if (success) {
                router.replace('/home');
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('Google login error:', error);
      Alert.alert('Login Error', 'Failed to sign in with Google. Please try again.');
    }
  }, [login, processSessionId, router]);

  const handleAppleLogin = useCallback(async () => {
    try {
      // Dynamically import to avoid crashes on non-iOS
      const AppleAuth = require('expo-apple-authentication');
      
      const isAvailable = await AppleAuth.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert('Not Available', 'Apple Sign-In is only available on iOS devices.');
        return;
      }
      
      const credential = await AppleAuth.signInAsync({
        requestedScopes: [
          AppleAuth.AppleAuthenticationScope.FULL_NAME,
          AppleAuth.AppleAuthenticationScope.EMAIL,
        ],
      });
      
      if (credential.identityToken) {
        // Build user info from Apple credential
        const firstName = credential.fullName?.givenName || '';
        const lastName = credential.fullName?.familyName || '';
        const fullName = `${firstName} ${lastName}`.trim() || 'Apple User';
        const email = credential.email || '';
        
        // Store Apple user data locally (Apple only provides name on first sign-in)
        if (firstName || email) {
          await AsyncStorage.setItem('apple_user_name', fullName);
          if (email) await AsyncStorage.setItem('apple_user_email', email);
        }
        
        // Retrieve stored data (for subsequent logins)
        const storedName = await AsyncStorage.getItem('apple_user_name') || fullName;
        const storedEmail = await AsyncStorage.getItem('apple_user_email') || email;
        
        // Set user in auth context
        updateUser({
          user_id: `apple_${credential.user}`,
          name: storedName,
          email: storedEmail || 'Apple ID',
        });
        
        // Store a session token for persistence
        await AsyncStorage.setItem('session_token', `apple_${credential.user}`);
        
        router.replace('/home');
      }
    } catch (e) {
      const error = e as any;
      if (error.code === 'ERR_REQUEST_CANCELED' || error.code === 'ERR_CANCELED') {
        console.log('Apple Sign-In canceled');
      } else {
        console.error('Apple Sign-In error:', e);
        // On non-iOS platforms, fall back to Google
        if (Platform.OS !== 'ios') {
          Alert.alert('Apple Sign-In', 'Apple Sign-In is only available on iOS. Please use Google Sign-In.', [
            { text: 'OK' }
          ]);
        } else {
          Alert.alert('Error', 'Failed to sign in with Apple. Please try again.');
        }
      }
    }
  }, [router, updateUser]);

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
          <Text style={styles.appName}>AVM AI</Text>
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
            activeOpacity={0.7}
          >
            <View style={styles.googleIconContainer}>
              <Text style={styles.googleIcon}>G</Text>
            </View>
            <Text style={styles.googleButtonText}>Continue with Google</Text>
          </TouchableOpacity>

          {/* Continue with Apple */}
          <TouchableOpacity
            style={styles.appleButton}
            onPress={handleAppleLogin}
            activeOpacity={0.7}
          >
            <Ionicons name="logo-apple" size={22} color="#000" />
            <Text style={styles.appleButtonText}>Continue with Apple</Text>
          </TouchableOpacity>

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
  footer: {
    marginTop: SPACING.md,
    alignItems: 'center',
  },
  footerLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
  },
});
