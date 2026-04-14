import React, { memo, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Animated, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS } from '../constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MAX_BUBBLE_WIDTH = SCREEN_WIDTH * 0.78;

interface ChatBubbleProps {
  content: string;
  isUser: boolean;
  imageUrl?: string;
  isNew?: boolean;
  onCopy?: () => void;
}

export const ChatBubble: React.FC<ChatBubbleProps> = memo(({
  content,
  isUser,
  imageUrl,
  isNew = false,
  onCopy,
}) => {
  const fadeAnim = useRef(new Animated.Value(isNew ? 0 : 1)).current;
  const slideAnim = useRef(new Animated.Value(isNew ? (isUser ? 30 : 0) : 0)).current;
  const slideYAnim = useRef(new Animated.Value(isNew && !isUser ? 15 : 0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isNew) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          friction: 8,
          tension: 50,
          useNativeDriver: true,
        }),
        Animated.spring(slideYAnim, {
          toValue: 0,
          friction: 8,
          tension: 50,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isNew]);

  const handleCopy = async () => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
    
    await Clipboard.setStringAsync(content || '');
    onCopy?.();
  };

  // Make sure content is a string
  const messageText = content || '';

  return (
    <Animated.View
      style={[
        styles.container,
        isUser ? styles.userContainer : styles.aiContainer,
        {
          opacity: fadeAnim,
          transform: [
            { translateX: slideAnim },
            { translateY: slideYAnim },
          ],
        },
      ]}
    >
      <Animated.View 
        style={[
          styles.bubble, 
          isUser ? styles.userBubble : styles.aiBubble,
          { transform: [{ scale: scaleAnim }] }
        ]}
      >
        {imageUrl && (
          <View style={styles.imageContainer}>
            <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover" />
          </View>
        )}
        <View style={styles.contentRow}>
          <Text 
            style={[styles.text, isUser ? styles.userText : styles.aiText]}
            selectable={true}
          >
            {messageText}
          </Text>
          {!isUser && messageText.length > 0 && (
            <TouchableOpacity
              onPress={handleCopy}
              style={styles.copyButton}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              activeOpacity={0.6}
            >
              <Ionicons name="copy-outline" size={16} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginVertical: SPACING.xs + 2,
    paddingHorizontal: SPACING.md,
  },
  userContainer: {
    alignItems: 'flex-end',
  },
  aiContainer: {
    alignItems: 'flex-start',
  },
  bubble: {
    maxWidth: MAX_BUBBLE_WIDTH,
    minWidth: 60,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 4,
    borderRadius: BORDER_RADIUS.xl,
    ...SHADOWS.small,
  },
  userBubble: {
    backgroundColor: COLORS.userBubble,
    borderBottomRightRadius: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.userBubbleBorder,
  },
  aiBubble: {
    backgroundColor: COLORS.aiBubble,
    borderBottomLeftRadius: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.aiBubbleBorder,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  text: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    lineHeight: 22,
  },
  userText: {
    color: '#FFFFFF',
  },
  aiText: {
    color: '#FFFFFF',
  },
  imageContainer: {
    marginBottom: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    overflow: 'hidden',
  },
  image: {
    width: MAX_BUBBLE_WIDTH - SPACING.md * 2,
    height: 200,
    borderRadius: BORDER_RADIUS.md,
  },
  copyButton: {
    marginLeft: SPACING.md,
    paddingTop: 2,
    paddingLeft: 4,
  },
});

export default ChatBubble;
