import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../src/contexts/AuthContext';
import { apiClient } from '../src/utils/api';
import { GradientBackground } from '../src/components/GradientBackground';
import { GlassCard } from '../src/components/GlassCard';
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS, VOICE_OPTIONS } from '../src/constants/theme';

interface SettingRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  value?: string;
  showArrow?: boolean;
  onPress?: () => void;
  danger?: boolean;
  iconColor?: string;
}

const SettingRow: React.FC<SettingRowProps> = ({
  icon,
  title,
  value,
  showArrow = true,
  onPress,
  danger = false,
  iconColor,
}) => (
  <TouchableOpacity
    style={styles.settingRow}
    onPress={onPress}
    disabled={!onPress}
    activeOpacity={0.7}
  >
    <View style={styles.settingLeft}>
      <Ionicons
        name={icon}
        size={20}
        color={iconColor || (danger ? COLORS.error : COLORS.primary)}
      />
      <Text style={[styles.settingTitle, danger && { color: COLORS.error }]}>{title}</Text>
    </View>
    <View style={styles.settingRight}>
      {value && <Text style={styles.settingValue}>{value}</Text>}
      {showArrow && onPress && (
        <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
      )}
    </View>
  </TouchableOpacity>
);

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, logout, isAuthenticated, login, updateUser } = useAuth();
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [showNameModal, setShowNameModal] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState(VOICE_OPTIONS[0]);
  const [newName, setNewName] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const userName = useMemo(() => user?.name || 'User', [user]);
  const userEmail = useMemo(() => user?.email || 'Not set', [user]);
  const memberSince = useMemo(() => {
    if (user?.created_at) {
      return new Date(user.created_at).toLocaleDateString();
    }
    return 'Unknown';
  }, [user]);

  const handleLogout = useCallback(() => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/');
        },
      },
    ]);
  }, [logout, router]);

  const handleVoiceSelect = useCallback((voice: typeof VOICE_OPTIONS[0]) => {
    setSelectedVoice(voice);
    setShowVoiceModal(false);
  }, []);

  const handleOpenNameModal = useCallback(() => {
    setNewName(userName);
    setShowNameModal(true);
  }, [userName]);

  const handleSaveName = useCallback(async () => {
    const trimmedName = newName.trim();
    if (!trimmedName || trimmedName === userName) {
      setShowNameModal(false);
      return;
    }
    
    setIsUpdating(true);
    try {
      const updatedUser = await apiClient.updateProfile(trimmedName);
      updateUser({ name: updatedUser.name });
      Alert.alert('Success', 'Display name updated successfully');
      setShowNameModal(false);
    } catch (error) {
      console.error('Update name error:', error);
      Alert.alert('Error', 'Failed to update display name. Please try again.');
    } finally {
      setIsUpdating(false);
    }
  }, [newName, userName, updateUser]);

  const renderNameModal = () => (
    <Modal visible={showNameModal} transparent animationType="fade">
      <KeyboardAvoidingView 
        style={styles.modalOverlay} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.nameModalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Change Display Name</Text>
            <TouchableOpacity onPress={() => setShowNameModal(false)}>
              <Ionicons name="close" size={24} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>
          
          <Text style={styles.nameModalLabel}>Enter your new display name</Text>
          <View style={styles.nameInputContainer}>
            <TextInput
              style={styles.nameInput}
              value={newName}
              onChangeText={setNewName}
              placeholder="Enter display name"
              placeholderTextColor={COLORS.textMuted}
              maxLength={50}
              autoFocus
              selectTextOnFocus
            />
          </View>
          
          <TouchableOpacity 
            style={[styles.saveNameButton, isUpdating && styles.saveNameButtonDisabled]} 
            onPress={handleSaveName}
            disabled={isUpdating || !newName.trim()}
            activeOpacity={0.7}
          >
            {isUpdating ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Text style={styles.saveNameButtonText}>Save Changes</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );

  const renderVoiceModal = () => (
    <Modal visible={showVoiceModal} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { paddingBottom: insets.bottom + SPACING.md }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Voice</Text>
            <TouchableOpacity onPress={() => setShowVoiceModal(false)}>
              <Ionicons name="close" size={24} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>
          
          <Text style={styles.voiceSectionLabel}>MALE VOICES</Text>
          {VOICE_OPTIONS.filter(v => v.gender === 'male').map((voice) => (
            <TouchableOpacity
              key={voice.id}
              style={[styles.voiceOption, selectedVoice.id === voice.id && styles.voiceOptionSelected]}
              onPress={() => handleVoiceSelect(voice)}
              activeOpacity={0.7}
            >
              <View style={styles.voiceInfo}>
                <Text style={styles.voiceName}>{voice.name}</Text>
                <Text style={styles.voiceDesc}>{voice.description}</Text>
              </View>
              {selectedVoice.id === voice.id && (
                <Ionicons name="checkmark-circle" size={24} color={COLORS.primary} />
              )}
            </TouchableOpacity>
          ))}

          <Text style={styles.voiceSectionLabel}>FEMALE VOICES</Text>
          {VOICE_OPTIONS.filter(v => v.gender === 'female').map((voice) => (
            <TouchableOpacity
              key={voice.id}
              style={[styles.voiceOption, selectedVoice.id === voice.id && styles.voiceOptionSelected]}
              onPress={() => handleVoiceSelect(voice)}
              activeOpacity={0.7}
            >
              <View style={styles.voiceInfo}>
                <Text style={styles.voiceName}>{voice.name}</Text>
                <Text style={styles.voiceDesc}>{voice.description}</Text>
              </View>
              {selectedVoice.id === voice.id && (
                <Ionicons name="checkmark-circle" size={24} color={COLORS.primary} />
              )}
            </TouchableOpacity>
          ))}

          <Text style={styles.voiceSectionLabel}>NEUTRAL</Text>
          {VOICE_OPTIONS.filter(v => v.gender === 'neutral').map((voice) => (
            <TouchableOpacity
              key={voice.id}
              style={[styles.voiceOption, selectedVoice.id === voice.id && styles.voiceOptionSelected]}
              onPress={() => handleVoiceSelect(voice)}
              activeOpacity={0.7}
            >
              <View style={styles.voiceInfo}>
                <Text style={styles.voiceName}>{voice.name}</Text>
                <Text style={styles.voiceDesc}>{voice.description}</Text>
              </View>
              {selectedVoice.id === voice.id && (
                <Ionicons name="checkmark-circle" size={24} color={COLORS.primary} />
              )}
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </Modal>
  );

  return (
    <GradientBackground showParticles={true}>
      <View style={[styles.container, { paddingTop: insets.top }]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Profile</Text>
          <View style={styles.backButton} />
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + SPACING.xl }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Avatar & Name */}
          <View style={styles.profileHeader}>
            <View style={styles.avatarContainer}>
              <Text style={styles.avatarText}>{userName[0]?.toUpperCase()}</Text>
            </View>
            <Text style={styles.userName}>{userName}</Text>
            <View style={styles.planBadge}>
              <Ionicons name="diamond-outline" size={16} color={COLORS.primary} />
              <Text style={styles.planText}>Free Plan</Text>
            </View>
          </View>

          {/* Stats */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>1</Text>
              <Text style={styles.statLabel}>Chats</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>0</Text>
              <Text style={styles.statLabel}>Messages</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>0</Text>
              <Text style={styles.statLabel}>Pinned</Text>
            </View>
          </View>

          {/* Account Section */}
          <Text style={styles.sectionTitle}>ACCOUNT</Text>
          <GlassCard style={styles.section} noPadding>
            <SettingRow icon="person-outline" title="Display Name" value={userName} showArrow={false} />
            <View style={styles.divider} />
            <SettingRow icon="mail-outline" title="Email" value={userEmail} showArrow={false} />
            <View style={styles.divider} />
            <SettingRow icon="chatbox-outline" title="Member Since" value={memberSince} showArrow={false} />
            <View style={styles.divider} />
            <SettingRow icon="shield-outline" title="AI Model" value="AVM GPT 7.2" showArrow={false} />
          </GlassCard>

          {/* Preferences Section */}
          <Text style={styles.sectionTitle}>PREFERENCES</Text>
          <GlassCard style={styles.section} noPadding>
            <SettingRow icon="moon-outline" title="Theme" value="Dark" />
            <View style={styles.divider} />
            <SettingRow 
              icon="mic-outline" 
              title="Voice" 
              value={`${selectedVoice.name} (${selectedVoice.gender})`}
              onPress={() => setShowVoiceModal(true)}
            />
          </GlassCard>

          {/* Subscription Section */}
          <Text style={styles.sectionTitle}>SUBSCRIPTION</Text>
          <GlassCard style={styles.upgradeCard} highlighted>
            <View style={styles.upgradeContent}>
              <Ionicons name="diamond" size={28} color={COLORS.primary} />
              <View style={styles.upgradeInfo}>
                <Text style={styles.upgradeTitle}>Upgrade to Pro</Text>
                <Text style={styles.upgradeDesc}>Unlimited chats, priority responses, advanced image generation</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
            </View>
          </GlassCard>

          {/* Manage Account Section */}
          <Text style={styles.sectionTitle}>MANAGE ACCOUNT</Text>
          <GlassCard style={styles.section} noPadding>
            <SettingRow icon="pencil-outline" title="Change Display Name" onPress={handleOpenNameModal} />
            <View style={styles.divider} />
            <SettingRow icon="log-out-outline" title="Sign Out" onPress={handleLogout} danger showArrow />
          </GlassCard>

          {/* About Section */}
          <Text style={styles.sectionTitle}>ABOUT</Text>
          <GlassCard style={styles.section} noPadding>
            <SettingRow icon="cube-outline" title="App Version" value="1.0.0" showArrow={false} />
            <View style={styles.divider} />
            <SettingRow icon="flash-outline" title="Powered by" value="AVM GPT Model 7.2" showArrow={false} />
          </GlassCard>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerLabel}>CEO Av Moin & Developer</Text>
            <Text style={styles.footerName}>Moin Hamdani</Text>
          </View>
        </ScrollView>

        {/* Voice Modal */}
        {renderVoiceModal()}
        
        {/* Name Edit Modal */}
        {renderNameModal()}
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
  },
  backButton: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: FONTS.sizes.lg, fontWeight: '600', color: COLORS.textPrimary },

  content: { flex: 1 },
  scrollContent: { padding: SPACING.lg },

  profileHeader: { alignItems: 'center', marginBottom: SPACING.lg },
  avatarContainer: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 3,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
    ...SHADOWS.glow,
  },
  avatarText: { fontSize: FONTS.sizes.title, fontWeight: '700', color: COLORS.primary },
  userName: { fontSize: FONTS.sizes.xl, fontWeight: '600', color: COLORS.textPrimary, marginBottom: SPACING.sm },
  planBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.cardBorderHighlight,
    borderRadius: BORDER_RADIUS.xxl,
    paddingVertical: SPACING.xs + 2,
    paddingHorizontal: SPACING.md,
  },
  planText: { fontSize: FONTS.sizes.sm, color: COLORS.primary, marginLeft: SPACING.xs, fontWeight: '600' },

  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: SPACING.lg,
  },
  statItem: {
    flex: 1,
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: BORDER_RADIUS.lg,
    paddingVertical: SPACING.md,
    marginHorizontal: SPACING.xs,
    alignItems: 'center',
    ...SHADOWS.small,
  },
  statNumber: { fontSize: FONTS.sizes.xl, fontWeight: '700', color: COLORS.primary },
  statLabel: { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary, marginTop: 2 },

  sectionTitle: {
    fontSize: FONTS.sizes.xs,
    fontWeight: '600',
    color: COLORS.textMuted,
    letterSpacing: 1,
    marginBottom: SPACING.sm,
    marginLeft: SPACING.xs,
  },
  section: { marginBottom: SPACING.lg },

  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
  },
  settingLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  settingTitle: { fontSize: FONTS.sizes.md, color: COLORS.textPrimary, marginLeft: SPACING.md },
  settingRight: { flexDirection: 'row', alignItems: 'center' },
  settingValue: { fontSize: FONTS.sizes.sm, color: COLORS.textMuted, marginRight: SPACING.xs },
  divider: { height: 1, backgroundColor: COLORS.cardBorder, marginLeft: SPACING.md + 20 + SPACING.md },

  upgradeCard: { marginBottom: SPACING.lg },
  upgradeContent: { flexDirection: 'row', alignItems: 'center' },
  upgradeInfo: { flex: 1, marginLeft: SPACING.md },
  upgradeTitle: { fontSize: FONTS.sizes.md, fontWeight: '600', color: COLORS.textPrimary },
  upgradeDesc: { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary, marginTop: 2 },

  footer: { alignItems: 'center', marginTop: SPACING.xl },
  footerLabel: { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary },
  footerName: { fontSize: FONTS.sizes.md, fontWeight: '600', color: COLORS.textCyan, marginTop: 2 },

  // Voice Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.drawerBg,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  modalTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  voiceSectionLabel: {
    fontSize: FONTS.sizes.xs,
    fontWeight: '600',
    color: COLORS.textMuted,
    letterSpacing: 1,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  voiceOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  voiceOptionSelected: {
    borderColor: COLORS.cardBorderHighlight,
    backgroundColor: 'rgba(0, 212, 255, 0.08)',
  },
  voiceInfo: { flex: 1 },
  voiceName: { fontSize: FONTS.sizes.md, fontWeight: '600', color: COLORS.textPrimary },
  voiceDesc: { fontSize: FONTS.sizes.sm, color: COLORS.textMuted, marginTop: 2 },

  // Name Edit Modal
  nameModalContent: {
    backgroundColor: COLORS.drawerBg,
    borderRadius: BORDER_RADIUS.xl,
    marginHorizontal: SPACING.lg,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  nameModalLabel: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  nameInputContainer: {
    backgroundColor: COLORS.inputBg,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    paddingHorizontal: SPACING.md,
    paddingVertical: Platform.OS === 'ios' ? SPACING.md : SPACING.sm,
    marginBottom: SPACING.lg,
  },
  nameInput: {
    fontSize: FONTS.sizes.lg,
    color: COLORS.textPrimary,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' as any } : {}),
  },
  saveNameButton: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.xxl,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    height: 50,
  },
  saveNameButtonDisabled: {
    opacity: 0.5,
  },
  saveNameButtonText: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
