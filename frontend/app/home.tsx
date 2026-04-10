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
  Modal,
  ScrollView,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import { useAuth } from '../src/contexts/AuthContext';
import { apiClient } from '../src/utils/api';
import { GradientBackground } from '../src/components/GradientBackground';
import { AnimatedLogo } from '../src/components/AnimatedLogo';
import { GlassCard } from '../src/components/GlassCard';
import { ChatBubble } from '../src/components/ChatBubble';
import { TypingIndicator } from '../src/components/TypingIndicator';
import { COLORS, SPACING, FONTS, BORDER_RADIUS } from '../src/constants/theme';

const APP_LOGO = 'https://customer-assets.emergentagent.com/job_e02b9589-9e1e-4a2d-bc03-21e1fc5f1b28/artifacts/qnqw0tos_F7A1B863-9E53-41FA-BC87-B622D901A324.jpeg';
const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  imageUrl?: string;
}

interface ChatHistory {
  id: string;
  title: string;
  date: string;
}

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const flatListRef = useRef<FlatList>(null);
  const inputRef = useRef<TextInput>(null);

  const userName = useMemo(() => user?.name?.split(' ')[0] || 'User', [user]);

  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [showDrawer, setShowDrawer] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [chatHistory] = useState<ChatHistory[]>([
    { id: '1', title: 'New Chat', date: new Date().toLocaleDateString() },
  ]);
  const sessionId = useRef(`session_${Date.now()}`).current;
  const drawerAnim = useRef(new Animated.Value(-SCREEN_WIDTH * 0.85)).current;

  // Request permissions
  useEffect(() => {
    (async () => {
      if (Platform.OS !== 'web') {
        await Audio.requestPermissionsAsync();
        await ImagePicker.requestCameraPermissionsAsync();
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      }
    })();
  }, []);

  // Drawer animation
  useEffect(() => {
    Animated.spring(drawerAnim, {
      toValue: showDrawer ? 0 : -SCREEN_WIDTH * 0.85,
      useNativeDriver: true,
      friction: 8,
    }).start();
  }, [showDrawer]);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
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
    };
    addMessage(userMessage);
    setInputText('');
    const imageToSend = selectedImage;
    setSelectedImage(null);

    try {
      const isImageRequest = /generate|create|draw|make|design|paint|illustrate|picture of|image of/i.test(text) &&
        /image|picture|photo|illustration|art|drawing|portrait|landscape/i.test(text);

      if (isImageRequest && !imageToSend) {
        const response = await apiClient.generateImage(text, sessionId);
        const aiMessage: Message = {
          id: `ai_${Date.now()}`,
          role: 'assistant',
          content: response.success
            ? (response.description || 'Here\'s your generated image:')
            : 'I couldn\'t generate that image. Please try a different description.',
          imageUrl: response.success ? response.image_base64 : undefined,
        };
        addMessage(aiMessage);
      } else {
        const imageBase64 = imageToSend?.replace(/^data:image\/\w+;base64,/, '');
        const response = await apiClient.chat(text, sessionId, imageBase64);
        const aiMessage: Message = {
          id: `ai_${Date.now()}`,
          role: 'assistant',
          content: response.response,
        };
        addMessage(aiMessage);

        if (!isMuted && Platform.OS !== 'web' && response.response.length < 500) {
          Speech.speak(response.response, { rate: 0.9, pitch: 1.0, language: 'en-US' });
        }
      }
    } catch (error) {
      addMessage({
        id: `error_${Date.now()}`,
        role: 'assistant',
        content: 'Sorry, something went wrong. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [inputText, selectedImage, isLoading, sessionId, addMessage, isMuted]);

  const handleMicPress = useCallback(async () => {
    if (isRecording) {
      // Stop recording
      if (Platform.OS === 'web') {
        const mediaRecorder = (window as any).__mediaRecorder;
        if (mediaRecorder) {
          mediaRecorder.stop();
          mediaRecorder.stream.getTracks().forEach((track: MediaStreamTrack) => track.stop());
        }
        setIsRecording(false);
        return;
      }
      if (recording) {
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
            setIsLoading(true);
            try {
              const res = await apiClient.transcribeAudio(base64);
              if (res.text) setInputText(res.text);
            } catch (e) {
              Alert.alert('Error', 'Failed to transcribe audio.');
            } finally {
              setIsLoading(false);
            }
          };
          reader.readAsDataURL(blob);
        }
      }
    } else {
      // Start recording
      try {
        if (Platform.OS === 'web') {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const mediaRecorder = new MediaRecorder(stream);
          const chunks: Blob[] = [];
          mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
          mediaRecorder.onstop = async () => {
            const blob = new Blob(chunks, { type: 'audio/webm' });
            const reader = new FileReader();
            reader.onloadend = async () => {
              const base64 = (reader.result as string).split(',')[1];
              setIsLoading(true);
              try {
                const res = await apiClient.transcribeAudio(base64);
                if (res.text) setInputText(res.text);
              } catch (e) {
                Alert.alert('Error', 'Failed to transcribe audio.');
              } finally {
                setIsLoading(false);
              }
            };
            reader.readAsDataURL(blob);
          };
          mediaRecorder.start();
          (window as any).__mediaRecorder = mediaRecorder;
          setIsRecording(true);
          return;
        }

        await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
        const { recording: newRecording } = await Audio.Recording.createAsync(
          Audio.RecordingOptionsPresets.HIGH_QUALITY
        );
        setRecording(newRecording);
        setIsRecording(true);
      } catch (error) {
        Alert.alert('Error', 'Failed to start recording.');
      }
    }
  }, [isRecording, recording]);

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
        setSelectedImage(asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri);
      }
    } catch (error) {
      console.error('Image picker error:', error);
    }
  }, []);

  const handleNewChat = useCallback(() => {
    setMessages([]);
    setShowDrawer(false);
  }, []);

  const handleLogout = useCallback(async () => {
    await logout();
    router.replace('/');
  }, [logout, router]);

  const renderWelcome = () => (
    <View style={styles.welcomeContainer}>
      <AnimatedLogo size={100} showRings={true} />
      <Text style={styles.welcomeTitle}>Hi {userName}!</Text>
      <Text style={styles.welcomeSubtitle}>Your intelligent assistant is ready to help</Text>
      <View style={styles.quickActions}>
        <TouchableOpacity style={styles.quickAction} onPress={() => setInputText('Ask me anything')}>
          <Text style={styles.quickActionText}>Ask me anything</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.quickAction} onPress={() => setInputText('Generate an image of ')}>
          <Text style={styles.quickActionText}>Generate images</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.quickAction} onPress={handleMicPress}>
          <Text style={styles.quickActionText}>Voice chat</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderMessage = useCallback(({ item }: { item: Message }) => (
    <ChatBubble
      content={item.content}
      isUser={item.role === 'user'}
      imageUrl={item.imageUrl}
    />
  ), []);

  const renderDrawer = () => (
    <Modal visible={showDrawer} transparent animationType="none">
      <TouchableOpacity style={styles.drawerOverlay} activeOpacity={1} onPress={() => setShowDrawer(false)}>
        <Animated.View style={[styles.drawer, { transform: [{ translateX: drawerAnim }] }]}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}}>
            <View style={[styles.drawerContent, { paddingTop: insets.top + SPACING.md }]}>
              {/* Close button */}
              <TouchableOpacity style={styles.drawerClose} onPress={() => setShowDrawer(false)}>
                <Ionicons name="close" size={24} color={COLORS.primary} />
              </TouchableOpacity>

              {/* User section */}
              <View style={styles.drawerUser}>
                <View style={styles.drawerAvatar}>
                  <Text style={styles.drawerAvatarText}>{userName[0]?.toUpperCase()}</Text>
                </View>
                <Text style={styles.drawerUserName}>{userName}</Text>
              </View>

              {/* Search */}
              <View style={styles.searchContainer}>
                <Ionicons name="search" size={18} color={COLORS.textMuted} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search chats..."
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>

              {/* Chat history */}
              <ScrollView style={styles.chatHistoryList}>
                {chatHistory.map((chat) => (
                  <GlassCard key={chat.id} style={styles.chatHistoryItem} highlighted>
                    <View style={styles.chatHistoryInfo}>
                      <Text style={styles.chatHistoryTitle}>{chat.title}</Text>
                      <Text style={styles.chatHistoryDate}>{chat.date}</Text>
                    </View>
                    <View style={styles.chatHistoryActions}>
                      <TouchableOpacity style={styles.chatHistoryAction}>
                        <Ionicons name="pin-outline" size={18} color={COLORS.textSecondary} />
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.chatHistoryAction}>
                        <Ionicons name="pencil-outline" size={18} color={COLORS.textSecondary} />
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.chatHistoryAction}>
                        <Ionicons name="trash-outline" size={18} color={COLORS.error} />
                      </TouchableOpacity>
                    </View>
                  </GlassCard>
                ))}
              </ScrollView>

              {/* Bottom actions */}
              <View style={[styles.drawerBottom, { paddingBottom: insets.bottom + SPACING.md }]}>
                <TouchableOpacity style={styles.drawerBottomItem}>
                  <Ionicons name="sunny-outline" size={22} color={COLORS.textSecondary} />
                  <Text style={styles.drawerBottomText}>Light Mode</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.drawerBottomItem} onPress={() => { setShowDrawer(false); router.push('/profile'); }}>
                  <Ionicons name="person-outline" size={22} color={COLORS.primary} />
                  <Text style={styles.drawerBottomText}>Profile</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.drawerBottomItem} onPress={handleLogout}>
                  <Ionicons name="log-out-outline" size={22} color={COLORS.error} />
                  <Text style={[styles.drawerBottomText, { color: COLORS.error }]}>Sign Out</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        </Animated.View>
      </TouchableOpacity>
    </Modal>
  );

  return (
    <GradientBackground showParticles={true}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top + SPACING.sm }]}>
          <TouchableOpacity onPress={() => setShowDrawer(true)} style={styles.headerButton}>
            <Ionicons name="menu" size={26} color={COLORS.primary} />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <Image source={{ uri: APP_LOGO }} style={styles.headerLogo} />
            <View>
              <Text style={styles.headerTitle}>Av Moin AI</Text>
              <Text style={styles.headerSubtitle}>AVM GPT 7.2</Text>
            </View>
          </View>

          <TouchableOpacity onPress={() => router.push('/profile')} style={styles.headerButton}>
            <Ionicons name="person-outline" size={24} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        {/* Content */}
        {messages.length === 0 ? (
          renderWelcome()
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            renderItem={renderMessage}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.messagesList}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={scrollToBottom}
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
            ListFooterComponent={isLoading ? <TypingIndicator /> : null}
          />
        )}

        {/* Selected image preview */}
        {selectedImage && (
          <View style={styles.imagePreviewContainer}>
            <Image source={{ uri: selectedImage }} style={styles.imagePreview} />
            <TouchableOpacity style={styles.removeImage} onPress={() => setSelectedImage(null)}>
              <Ionicons name="close-circle" size={24} color={COLORS.error} />
            </TouchableOpacity>
          </View>
        )}

        {/* Input bar */}
        <View style={[styles.inputBar, { paddingBottom: insets.bottom || SPACING.md }]}>
          <View style={styles.inputRow}>
            <TouchableOpacity style={styles.inputAction} onPress={handleCamera}>
              <Ionicons name="images-outline" size={22} color={COLORS.primary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.inputAction} onPress={handleCamera}>
              <Ionicons name="camera-outline" size={22} color={COLORS.primary} />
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
              />
            </View>

            <TouchableOpacity
              style={[styles.inputAction, isRecording && styles.recordingActive]}
              onPress={handleMicPress}
            >
              <Ionicons
                name={isRecording ? 'stop' : 'mic-outline'}
                size={22}
                color={isRecording ? COLORS.error : COLORS.primary}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.inputAction}
              onPress={() => setIsMuted(!isMuted)}
            >
              <Ionicons
                name={isMuted ? 'volume-mute-outline' : 'volume-high-outline'}
                size={22}
                color={COLORS.textSecondary}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.sendButton, (!inputText.trim() && !selectedImage) && styles.sendButtonDisabled]}
              onPress={handleSend}
              disabled={(!inputText.trim() && !selectedImage) || isLoading}
            >
              <Ionicons name="send" size={18} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Drawer */}
        {renderDrawer()}
      </KeyboardAvoidingView>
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
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
  },
  headerButton: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerCenter: { flexDirection: 'row', alignItems: 'center' },
  headerLogo: { width: 36, height: 36, borderRadius: 10, marginRight: SPACING.sm },
  headerTitle: { fontSize: FONTS.sizes.lg, fontWeight: '600', color: COLORS.textPrimary },
  headerSubtitle: { fontSize: FONTS.sizes.xs, color: COLORS.textMuted },

  welcomeContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: SPACING.lg },
  welcomeTitle: { fontSize: FONTS.sizes.xxl, fontWeight: '700', color: COLORS.textPrimary, marginTop: SPACING.lg },
  welcomeSubtitle: { fontSize: FONTS.sizes.md, color: COLORS.textSecondary, marginTop: SPACING.xs, textAlign: 'center' },
  quickActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: SPACING.xl, gap: SPACING.sm },
  quickAction: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: BORDER_RADIUS.xxl,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
  },
  quickActionText: { color: COLORS.textPrimary, fontSize: FONTS.sizes.md },

  messagesList: { paddingVertical: SPACING.md, flexGrow: 1 },

  imagePreviewContainer: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm },
  imagePreview: { width: 80, height: 80, borderRadius: BORDER_RADIUS.md },
  removeImage: { position: 'absolute', top: 0, left: 64 },

  inputBar: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardBorder,
    backgroundColor: COLORS.cardBg,
  },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: SPACING.xs },
  inputAction: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.inputBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  recordingActive: { backgroundColor: 'rgba(255, 82, 82, 0.2)' },
  inputContainer: {
    flex: 1,
    backgroundColor: COLORS.inputBg,
    borderRadius: BORDER_RADIUS.xxl,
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
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' as any } : {}),
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: { backgroundColor: COLORS.inputBg },

  // Drawer
  drawerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  drawer: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: SCREEN_WIDTH * 0.85,
    backgroundColor: COLORS.drawerBg,
  },
  drawerContent: { flex: 1, paddingHorizontal: SPACING.md },
  drawerClose: { alignSelf: 'flex-start', padding: SPACING.sm },
  drawerUser: { flexDirection: 'row', alignItems: 'center', marginTop: SPACING.md, marginBottom: SPACING.lg },
  drawerAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.tealRing,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  drawerAvatarText: { fontSize: FONTS.sizes.xl, fontWeight: '700', color: COLORS.primary },
  drawerUserName: { fontSize: FONTS.sizes.lg, fontWeight: '600', color: COLORS.textPrimary },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.inputBg,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  searchInput: { flex: 1, marginLeft: SPACING.sm, color: COLORS.textPrimary, fontSize: FONTS.sizes.md },

  chatHistoryList: { flex: 1 },
  chatHistoryItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.sm },
  chatHistoryInfo: { flex: 1 },
  chatHistoryTitle: { fontSize: FONTS.sizes.md, fontWeight: '600', color: COLORS.textPrimary },
  chatHistoryDate: { fontSize: FONTS.sizes.xs, color: COLORS.textMuted, marginTop: 2 },
  chatHistoryActions: { flexDirection: 'row', gap: SPACING.sm },
  chatHistoryAction: { padding: SPACING.xs },

  drawerBottom: { borderTopWidth: 1, borderTopColor: COLORS.cardBorder, paddingTop: SPACING.md },
  drawerBottomItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: SPACING.sm },
  drawerBottomText: { fontSize: FONTS.sizes.md, color: COLORS.textPrimary, marginLeft: SPACING.md },
});
