import React, { memo, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Animated, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { COLORS, SPACING, FONTS, BORDER_RADIUS } from '../constants/theme';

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
  onCopy 
}) => {
  const fadeAnim = useRef(new Animated.Value(isNew ? 0 : 1)).current;
  const slideAnim = useRef(new Animated.Value(isNew ? 20 : 0)).current;

  useEffect(() => {
    if (isNew) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isNew]);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(content);
    onCopy?.();
  };

  return (
    <Animated.View 
      style={[
        styles.container, 
        isUser ? styles.userContainer : styles.aiContainer,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        }
      ]}
    >
      <View style={[styles.bubble, isUser ? styles.userBubble : styles.aiBubble]}>
        {imageUrl && (
          <View style={styles.imageContainer}>
            <Image 
              source={{ uri: imageUrl }} 
              style={styles.image}
              resizeMode="cover"
            />
          </View>
        )}
        <Text style={[styles.text, isUser ? styles.userText : styles.aiText]}>
          {content}
        </Text>
        {!isUser && (
          <TouchableOpacity 
            onPress={handleCopy} 
            style={styles.copyButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="copy-outline" size={14} color={COLORS.textMuted} />
          </TouchableOpacity>
        )}
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginVertical: SPACING.xs,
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
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    borderRadius: BORDER_RADIUS.xl,
    position: 'relative',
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
  text: {
    fontSize: FONTS.sizes.md,
    lineHeight: 22,
  },
  userText: {
    color: COLORS.textPrimary,
  },
  aiText: {
    color: COLORS.textPrimary,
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
    position: 'absolute',
    bottom: 6,
    right: 10,
    padding: 2,
  },
});

export default ChatBubble;
