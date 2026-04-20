import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Alert,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GradientBackground } from '../src/components/GradientBackground';
import { GlassCard } from '../src/components/GlassCard';
import { apiClient } from '../src/utils/api';
import { COLORS, SPACING, FONTS, BORDER_RADIUS } from '../src/constants/theme';

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

interface Reminder {
  reminder_id: string;
  task: string;
  reminder_time: string;
  created_at: string;
}

export default function RemindersScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadReminders = useCallback(async () => {
    try {
      setIsLoading(true);
      
      // Try backend first
      let allReminders: Reminder[] = [];
      try {
        const data = await apiClient.getReminders();
        allReminders = data.reminders || [];
      } catch (e) {
        console.log('Backend reminders unavailable');
      }
      
      // Also load from local storage
      try {
        const localData = await AsyncStorage.getItem('avm_reminders');
        if (localData) {
          const localReminders = JSON.parse(localData);
          const existingIds = new Set(allReminders.map(r => r.reminder_id));
          const newLocal = localReminders.filter((r: Reminder) => !existingIds.has(r.reminder_id));
          allReminders = [...allReminders, ...newLocal];
        }
      } catch (e) {
        console.log('Local reminders unavailable');
      }
      
      // Sort by time
      allReminders.sort((a, b) => new Date(a.reminder_time).getTime() - new Date(b.reminder_time).getTime());
      setReminders(allReminders);
    } catch (error) {
      console.log('Could not load reminders');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReminders();
    // Request notification permissions
    (async () => {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        console.log('Notification permissions not granted');
      }
    })();
  }, [loadReminders]);

  const handleDelete = useCallback(async (reminderId: string) => {
    Alert.alert('Delete Reminder', 'Are you sure you want to delete this reminder?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.deleteReminder(reminderId);
          } catch (e) {
            console.log('Backend delete failed');
          }
          // Also remove from local storage
          try {
            const localData = await AsyncStorage.getItem('avm_reminders');
            if (localData) {
              const localReminders = JSON.parse(localData).filter((r: Reminder) => r.reminder_id !== reminderId);
              await AsyncStorage.setItem('avm_reminders', JSON.stringify(localReminders));
            }
          } catch (e) {}
          // Cancel the scheduled notification
          try {
            await Notifications.cancelScheduledNotificationAsync(reminderId);
          } catch (e) {}
          setReminders(prev => prev.filter(r => r.reminder_id !== reminderId));
        },
      },
    ]);
  }, []);

  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const now = new Date();
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      if (date.toDateString() === now.toDateString()) {
        return `Today at ${timeStr}`;
      } else if (date.toDateString() === tomorrow.toDateString()) {
        return `Tomorrow at ${timeStr}`;
      } else {
        return `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })} at ${timeStr}`;
      }
    } catch (e) {
      return isoString;
    }
  };

  const isUpcoming = (isoString: string) => {
    try {
      return new Date(isoString) > new Date();
    } catch (e) {
      return true;
    }
  };

  const renderReminder = ({ item }: { item: Reminder }) => {
    const upcoming = isUpcoming(item.reminder_time);

    return (
      <GlassCard style={styles.reminderCard}>
        <View style={styles.reminderContent}>
          <View style={[styles.reminderIcon, !upcoming && styles.reminderIconPast]}>
            <Ionicons
              name={upcoming ? 'alarm-outline' : 'checkmark-circle-outline'}
              size={24}
              color={upcoming ? COLORS.primary : COLORS.success}
            />
          </View>
          <View style={styles.reminderInfo}>
            <Text style={[styles.reminderTask, !upcoming && styles.reminderTaskPast]}>
              {item.task}
            </Text>
            <Text style={styles.reminderTime}>{formatTime(item.reminder_time)}</Text>
          </View>
          <TouchableOpacity
            onPress={() => handleDelete(item.reminder_id)}
            style={styles.deleteBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="trash-outline" size={20} color={COLORS.error} />
          </TouchableOpacity>
        </View>
      </GlassCard>
    );
  };

  const upcomingReminders = reminders.filter(r => isUpcoming(r.reminder_time));
  const pastReminders = reminders.filter(r => !isUpcoming(r.reminder_time));

  return (
    <GradientBackground showParticles={false}>
      <View style={[styles.container, { paddingTop: insets.top }]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Reminders</Text>
          <View style={styles.backButton} />
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : reminders.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="alarm-outline" size={64} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>No Reminders</Text>
            <Text style={styles.emptySubtitle}>
              Ask AVM AI to set a reminder for you!{'\n'}
              Try saying "Remind me to call mom at 5 PM"
            </Text>
            <TouchableOpacity
              style={styles.goToChatBtn}
              onPress={() => router.push('/home')}
              activeOpacity={0.7}
            >
              <Ionicons name="chatbubble-outline" size={20} color="#FFF" />
              <Text style={styles.goToChatText}>Go to Chat</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={[...upcomingReminders, ...pastReminders]}
            renderItem={renderReminder}
            keyExtractor={(item) => item.reminder_id}
            contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + SPACING.lg }]}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={
              upcomingReminders.length > 0 ? (
                <Text style={styles.sectionTitle}>UPCOMING</Text>
              ) : null
            }
            ItemSeparatorComponent={() => <View style={{ height: SPACING.sm }} />}
          />
        )}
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
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  emptyTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: SPACING.lg,
  },
  emptySubtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.sm,
    lineHeight: 22,
  },
  goToChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.xxl,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    marginTop: SPACING.xl,
    gap: SPACING.sm,
  },
  goToChatText: { color: '#FFF', fontSize: FONTS.sizes.md, fontWeight: '600' },
  listContent: { padding: SPACING.md },
  sectionTitle: {
    fontSize: FONTS.sizes.xs,
    fontWeight: '600',
    color: COLORS.textMuted,
    letterSpacing: 1,
    marginBottom: SPACING.sm,
    marginLeft: SPACING.xs,
  },
  reminderCard: { marginBottom: 0 },
  reminderContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reminderIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 212, 255, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  reminderIconPast: {
    backgroundColor: 'rgba(0, 230, 118, 0.12)',
  },
  reminderInfo: { flex: 1 },
  reminderTask: {
    fontSize: FONTS.sizes.md,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  reminderTaskPast: {
    color: COLORS.textSecondary,
  },
  reminderTime: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  deleteBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
