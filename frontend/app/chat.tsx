import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  Dimensions,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as Clipboard from 'expo-clipboard';
import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import { useAuth } from '../src/contexts/AuthContext';
import { apiClient } from '../src/utils/api';
import { GradientBackground } from '../src/components/GradientBackground';
import { ChatBubble } from '../src/components/ChatBubble';
import { TypingIndicator } from '../src/components/TypingIndicator';
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS } from '../src/constants/theme';

const APP_LOGO = 'https://customer-assets.emergentagent.com/job_e02b9589-9e1e-4a2d-bc03-21e1fc5f1b28/artifacts/qnqw0tos_F7A1B863-9E53-41FA-BC87-B622D901A324.jpeg';
const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  imageUrl?: string;
  isNew?: boolean;
}

export default function ChatScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const flatListRef = useRef<FlatList>(null);
  const inputRef = useRef<TextInput>(null);

  const userName = useMemo(() => user?.name?.split(' ')[0] || 'there', [user]);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Hi ${userName}! I'm Av Moin AI, your intelligent assistant.\n\nI can help you with:\n• Answering questions\n• Generating images\n• Analyzing photos\n• Voice conversations`,
      isNew: false,
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const sessionId = useRef(`session_${Date.now()}`).current;

  // Request permissions on mount
  useEffect(() => {
    const requestPermissions = async () => {
      if (Platform.OS !== 'web') {
        await Audio.requestPermissionsAsync();
        await ImagePicker.requestCameraPermissionsAsync();
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      }
    };
    requestPermissions();
  }, []);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, []);

  const addMessage = useCallback((message: Message) => {
    setMessages(prev => [...prev, message]);
    scrollToBottom();
  }, [scrollToBottom]);

  const handleSend = useCallback(async () => {
    const text = inputText.trim();
    if (!text && !selectedImage) return;
    if (isLoading) return;

    Keyboard.dismiss();
    setIsLoading(true);

    const userMessage: Message = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: text || 'Analyze this image',
      imageUrl: selectedImage || undefined,
      isNew: true,
    };
    addMessage(userMessage);
    setInputText('');
    const imageToSend = selectedImage;
    setSelectedImage(null);

    try {
      // Check if it's an image generation request
      const isImageRequest = /generate|create|draw|make|design|paint|illustrate|picture of|image of/i.test(text) && 
                            /image|picture|photo|illustration|art|drawing|portrait|landscape/i.test(text);

      if (isImageRequest && !imageToSend) {
        // Generate image
        const response = await apiClient.generateImage(text, sessionId);
        
        const aiMessage: Message = {
          id: `ai_${Date.now()}`,
          role: 'assistant',
          content: response.success 
            ? (response.description || 'Here\'s your generated image:')
            : 'I couldn\'t generate that image. Please try a different description.',
          imageUrl: response.success ? response.image_base64 : undefined,
          isNew: true,
        };
        addMessage(aiMessage);
      } else {
        // Regular chat or image analysis
        const imageBase64 = imageToSend 
          ? imageToSend.replace(/^data:image\/\w+;base64,/, '') 
          : undefined;
        
        const response = await apiClient.chat(text, sessionId, imageBase64);

        const aiMessage: Message = {
          id: `ai_${Date.now()}`,
          role: 'assistant',
          content: response.response,
          isNew: true,
        };
        addMessage(aiMessage);

        // Speak the response (optional - only on native)
        if (Platform.OS !== 'web' && response.response.length < 500) {
          Speech.speak(response.response, { 
            rate: 0.9,
            pitch: 1.0,
            language: 'en-US',
          });
        }
      }
    } catch (error: any) {
      console.error('Send error:', error);
      addMessage({
        id: `error_${Date.now()}`,
        role: 'assistant',
        content: 'Sorry, something went wrong. Please try again.',
        isNew: true,
      });
    } finally {
      setIsLoading(false);
    }
  }, [inputText, selectedImage, isLoading, sessionId, addMessage]);

  const startRecording = useCallback(async () => {
    try {
      if (Platform.OS === 'web') {
        // Web recording using MediaRecorder
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream);
        const chunks: Blob[] = [];

        mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
        mediaRecorder.onstop = async () => {
          const blob = new Blob(chunks, { type: 'audio/webm' });
          const reader = new FileReader();
          reader.onloadend = async () => {
            const base64 = (reader.result as string).split(',')[1];
            await transcribeAudio(base64);
          };
          reader.readAsDataURL(blob);
        };

        mediaRecorder.start();
        (window as any).__mediaRecorder = mediaRecorder;
        setIsRecording(true);
        return;
      }

      // Native recording
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording: newRecording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      setRecording(newRecording);
      setIsRecording(true);
    } catch (error) {
      console.error('Recording error:', error);
      Alert.alert('Error', 'Failed to start recording. Please check microphone permissions.');
    }
  }, []);

  const stopRecording = useCallback(async () => {
    try {
      if (Platform.OS === 'web') {
        const mediaRecorder = (window as any).__mediaRecorder;
        if (mediaRecorder) {
          mediaRecorder.stop();
          mediaRecorder.stream.getTracks().forEach((track: MediaStreamTrack) => track.stop());
        }
        setIsRecording(false);
        return;
      }

      if (!recording) return;

      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);
      setIsRecording(false);

      if (uri) {
        const response = await fetch(uri);
        const blob = await response.blob();
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = (reader.result as string).split(',')[1];
          await transcribeAudio(base64);
        };
        reader.readAsDataURL(blob);
      }
    } catch (error) {
      console.error('Stop recording error:', error);
      setIsRecording(false);
    }
  }, [recording]);

  const transcribeAudio = useCallback(async (base64: string) => {
    setIsLoading(true);
    try {
      const response = await apiClient.transcribeAudio(base64);
      if (response.text) {
        setInputText(response.text);
      }
    } catch (error) {
      console.error('Transcription error:', error);
      Alert.alert('Error', 'Failed to transcribe audio.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleMicPress = useCallback(() => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  }, [isRecording, startRecording, stopRecording]);

  const handleCamera = useCallback(async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        const base64 = asset.base64 
          ? `data:image/jpeg;base64,${asset.base64}` 
          : asset.uri;
        setSelectedImage(base64);
      }
    } catch (error) {
      console.error('Image picker error:', error);
    }
  }, []);

  const handleCopy = useCallback(() => {
    // Toast or haptic feedback could be added here
  }, []);

  const handleNewChat = useCallback(() => {
    setMessages([{
      id: 'welcome_new',
      role: 'assistant',
      content: `Starting a fresh conversation. How can I help you?`,
      isNew: true,
    }]);
  }, []);

  const renderMessage = useCallback(({ item }: { item: Message }) => (
    <ChatBubble
      content={item.content}
      isUser={item.role === 'user'}
      imageUrl={item.imageUrl}
      isNew={item.isNew}
      onCopy={handleCopy}
    />
  ), [handleCopy]);

  const keyExtractor = useCallback((item: Message) => item.id, []);

  return (
    <GradientBackground showParticles={false}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top + SPACING.sm }]}>
          <TouchableOpacity 
            onPress={handleNewChat}
            style={styles.headerButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="add-circle-outline" size={26} color={COLORS.textSecondary} />
          </TouchableOpacity>
          
          <View style={styles.headerCenter}>
            <Image source={{ uri: APP_LOGO }} style={styles.headerLogo} />
            <View>
              <Text style={styles.headerTitle}>Av Moin AI</Text>
              <View style={styles.statusContainer}>
                <View style={styles.statusDot} />
                <Text style={styles.statusText}>Online</Text>
              </View>
            </View>
          </View>

          <TouchableOpacity 
            onPress={() => router.push('/settings')}
            style={styles.headerButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="settings-outline" size={24} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Messages */}
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={keyExtractor}
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={scrollToBottom}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          ListFooterComponent={isLoading ? <TypingIndicator /> : null}
        />

        {/* Selected Image Preview */}
        {selectedImage && (
          <View style={styles.imagePreviewContainer}>
            <Image source={{ uri: selectedImage }} style={styles.imagePreview} />
            <TouchableOpacity 
              onPress={() => setSelectedImage(null)}
              style={styles.removeImageButton}
            >
              <Ionicons name="close-circle" size={24} color={COLORS.error} />
            </TouchableOpacity>
          </View>
        )}

        {/* Input Area */}
        <View style={[styles.inputArea, { paddingBottom: insets.bottom || SPACING.md }]}>
          <View style={styles.inputRow}>
            <TouchableOpacity 
              onPress={handleCamera}
              style={styles.actionButton}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="camera" size={22} color={COLORS.textSecondary} />
            </TouchableOpacity>

            <View style={styles.inputContainer}>
              <TextInput
                ref={inputRef}
                style={styles.input}
                placeholder="Message Av Moin AI..."
                placeholderTextColor={COLORS.textMuted}
                value={inputText}
                onChangeText={setInputText}
                multiline
                maxLength={2000}
                editable={!isLoading}
                returnKeyType="default"
                blurOnSubmit={false}
              />
            </View>

            <TouchableOpacity 
              onPress={handleMicPress}
              style={[styles.actionButton, isRecording && styles.recordingButton]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons 
                name={isRecording ? 'stop' : 'mic'} 
                size={22} 
                color={isRecording ? COLORS.error : COLORS.textSecondary} 
              />
            </TouchableOpacity>

            <TouchableOpacity 
              onPress={handleSend}
              style={[
                styles.sendButton,
                (!inputText.trim() && !selectedImage) && styles.sendButtonDisabled
              ]}
              disabled={(!inputText.trim() && !selectedImage) || isLoading}
            >
              <Ionicons 
                name="arrow-up" 
                size={20} 
                color={(!inputText.trim() && !selectedImage) ? COLORS.textMuted : '#FFF'} 
              />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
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
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.glassBorder,
  },
  headerButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerLogo: {
    width: 36,
    height: 36,
    borderRadius: 10,
    marginRight: SPACING.sm,
  },
  headerTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.success,
    marginRight: 4,
  },
  statusText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.success,
  },
  messagesList: {
    paddingVertical: SPACING.md,
    flexGrow: 1,
  },
  imagePreviewContainer: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    alignItems: 'flex-start',
  },
  imagePreview: {
    width: 80,
    height: 80,
    borderRadius: BORDER_RADIUS.md,
  },
  removeImageButton: {
    position: 'absolute',
    top: 0,
    left: SPACING.md + 64,
  },
  inputArea: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.glassBorder,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: SPACING.sm,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.inputBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  recordingButton: {
    backgroundColor: 'rgba(255, 82, 82, 0.2)',
  },
  inputContainer: {
    flex: 1,
    backgroundColor: COLORS.inputBg,
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    paddingHorizontal: SPACING.md,
    paddingVertical: Platform.OS === 'ios' ? SPACING.sm : 2,
    minHeight: 44,
    maxHeight: 120,
    justifyContent: 'center',
  },
  input: {
    color: COLORS.textPrimary,
    fontSize: FONTS.sizes.md,
    lineHeight: 20,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' as any } : {}),
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.glow,
  },
  sendButtonDisabled: {
    backgroundColor: COLORS.inputBg,
    shadowOpacity: 0,
  },
});
