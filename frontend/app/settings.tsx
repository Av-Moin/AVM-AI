import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../src/contexts/AuthContext';
import { GradientBackground } from '../src/components/GradientBackground';
import { GlassCard } from '../src/components/GlassCard';
import { PremiumButton } from '../src/components/PremiumButton';
import { COLORS, SPACING, FONTS, BORDER_RADIUS } from '../src/constants/theme';

const APP_LOGO = 'https://customer-assets.emergentagent.com/job_e02b9589-9e1e-4a2d-bc03-21e1fc5f1b28/artifacts/qnqw0tos_F7A1B863-9E53-41FA-BC87-B622D901A324.jpeg';

interface SettingItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  value?: string;
  onPress?: () => void;
  showArrow?: boolean;
  danger?: boolean;
}

const SettingItem: React.FC<SettingItemProps> = ({ 
  icon, 
  title, 
  value, 
  onPress, 
  showArrow = true,
  danger = false,
}) => (
  <TouchableOpacity 
    style={styles.settingItem} 
    onPress={onPress}
    activeOpacity={0.7}
    disabled={!onPress}
  >
    <View style={styles.settingLeft}>
      <View style={[styles.settingIcon, danger && styles.settingIconDanger]}>
        <Ionicons 
          name={icon} 
          size={20} 
          color={danger ? COLORS.error : COLORS.textSecondary} 
        />
      </View>
      <Text style={[styles.settingTitle, danger && styles.settingTitleDanger]}>
        {title}
      </Text>
    </View>
    <View style={styles.settingRight}>
      {value && <Text style={styles.settingValue}>{value}</Text>}
      {showArrow && onPress && (
        <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
      )}
    </View>
  </TouchableOpacity>
);

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, logout, isAuthenticated, login } = useAuth();

  const handleLogout = useCallback(() => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Sign Out', 
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/');
          }
        },
      ]
    );
  }, [logout, router]);

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  return (
    <GradientBackground showParticles={false}>
      <View style={[styles.container, { paddingTop: insets.top }]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            onPress={handleBack}
            style={styles.backButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="chevron-back" size={28} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Settings</Text>
          <View style={styles.backButton} />
        </View>

        <ScrollView 
          style={styles.content}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + SPACING.xl }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Profile Section */}
          <GlassCard style={styles.profileCard}>
            <View style={styles.profileHeader}>
              {user?.picture ? (
                <Image source={{ uri: user.picture }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Ionicons name="person" size={40} color={COLORS.accent} />
                </View>
              )}
              <View style={styles.profileInfo}>
                <Text style={styles.profileName}>
                  {user?.name || 'Guest User'}
                </Text>
                <Text style={styles.profileEmail}>
                  {user?.email || 'Not signed in'}
                </Text>
              </View>
            </View>

            {!isAuthenticated && (
              <PremiumButton
                title="Sign in with Google"
                icon="logo-google"
                onPress={login}
                variant="primary"
                size="medium"
                style={styles.signInButton}
              />
            )}
          </GlassCard>

          {/* General Settings */}
          <Text style={styles.sectionTitle}>General</Text>
          <GlassCard style={styles.settingsCard} noPadding>
            <SettingItem 
              icon="moon-outline" 
              title="Dark Mode" 
              value="On"
              showArrow={false}
            />
            <View style={styles.separator} />
            <SettingItem 
              icon="notifications-outline" 
              title="Notifications" 
              value="Enabled"
            />
            <View style={styles.separator} />
            <SettingItem 
              icon="language-outline" 
              title="Language" 
              value="English"
            />
          </GlassCard>

          {/* Voice Settings */}
          <Text style={styles.sectionTitle}>Voice</Text>
          <GlassCard style={styles.settingsCard} noPadding>
            <SettingItem 
              icon="volume-high-outline" 
              title="Voice Output" 
              value="Enabled"
            />
            <View style={styles.separator} />
            <SettingItem 
              icon="person-circle-outline" 
              title="Voice Type" 
              value="Default"
            />
          </GlassCard>

          {/* About */}
          <Text style={styles.sectionTitle}>About</Text>
          <GlassCard style={styles.settingsCard} noPadding>
            <SettingItem 
              icon="information-circle-outline" 
              title="Version" 
              value="1.0.0"
              showArrow={false}
            />
            <View style={styles.separator} />
            <SettingItem 
              icon="document-text-outline" 
              title="Terms of Service" 
            />
            <View style={styles.separator} />
            <SettingItem 
              icon="shield-checkmark-outline" 
              title="Privacy Policy" 
            />
            <View style={styles.separator} />
            <SettingItem 
              icon="help-circle-outline" 
              title="Help & Support" 
            />
          </GlassCard>

          {/* Sign Out */}
          {isAuthenticated && (
            <>
              <Text style={styles.sectionTitle}>Account</Text>
              <GlassCard style={styles.settingsCard} noPadding>
                <SettingItem 
                  icon="log-out-outline" 
                  title="Sign Out" 
                  onPress={handleLogout}
                  showArrow={false}
                  danger
                />
              </GlassCard>
            </>
          )}

          {/* App Branding */}
          <View style={styles.branding}>
            <Image source={{ uri: APP_LOGO }} style={styles.brandingLogo} />
            <Text style={styles.brandingName}>Av Moin AI</Text>
            <Text style={styles.brandingTagline}>Your Intelligent Assistant</Text>
          </View>
        </ScrollView>
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.glassBorder,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.lg,
  },
  profileCard: {
    marginBottom: SPACING.lg,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 2,
    borderColor: COLORS.accent,
  },
  avatarPlaceholder: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: COLORS.glassBg,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.glassBorder,
  },
  profileInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  profileName: {
    fontSize: FONTS.sizes.xl,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  profileEmail: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
  },
  signInButton: {
    marginTop: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: SPACING.sm,
    marginLeft: SPACING.xs,
  },
  settingsCard: {
    marginBottom: SPACING.lg,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.glassBg,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  settingIconDanger: {
    backgroundColor: 'rgba(255, 82, 82, 0.15)',
  },
  settingTitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textPrimary,
  },
  settingTitleDanger: {
    color: COLORS.error,
  },
  settingRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingValue: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
    marginRight: SPACING.xs,
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.glassBorder,
    marginLeft: SPACING.md + 36 + SPACING.md,
  },
  branding: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
  },
  brandingLogo: {
    width: 50,
    height: 50,
    borderRadius: 14,
    marginBottom: SPACING.sm,
  },
  brandingName: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  brandingTagline: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});
