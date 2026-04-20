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
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import * as Clipboard from 'expo-clipboard';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../src/contexts/AuthContext';
import { apiClient } from '../src/utils/api';
import { GradientBackground } from '../src/components/GradientBackground';
import { AnimatedLogo } from '../src/components/AnimatedLogo';
import { GlassCard } from '../src/components/GlassCard';
import { TypingIndicator } from '../src/components/TypingIndicator';
import { COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS, VOICE_OPTIONS } from '../src/constants/theme';

const APP_LOGO = 'https://customer-assets.emergentagent.com/job_e02b9589-9e1e-4a2d-bc03-21e1fc5f1b28/artifacts/qnqw0tos_F7A1B863-9E53-41FA-BC87-B622D901A324.jpeg';
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MAX_BUBBLE_WIDTH = SCREEN_WIDTH * 0.78;

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  imageUrl?: string;
}

interface ChatSession {
  id: string;
  title: string;
  preview: string;
  timestamp: Date;
  messages: Message[];
}

// Simple chat bubble component - NO flex on text to avoid native issues
const MessageBubble = ({ message, onCopy, onSaveImage, onShareImage }: { 
  message: Message; 
  onCopy: (text: string) => void;
  onSaveImage: (imageUrl: string) => void;
  onShareImage: (imageUrl: string) => void;
}) => {
  const isUser = message.role === 'user';
  const textContent = String(message.content || '');
  
  return (
    <View style={[bubbleStyles.container, isUser ? bubbleStyles.userContainer : bubbleStyles.aiContainer]}>
      <View style={[bubbleStyles.bubble, isUser ? bubbleStyles.userBubble : bubbleStyles.aiBubble]}>
        {message.imageUrl && (
          <View>
            <Image source={{ uri: message.imageUrl }} style={bubbleStyles.image} resizeMode="cover" />
            {!isUser && (
              <View style={bubbleStyles.imageActions}>
                <TouchableOpacity
                  onPress={() => onSaveImage(message.imageUrl!)}
                  style={bubbleStyles.imageActionBtn}
                  activeOpacity={0.7}
                >
                  <Ionicons name="download-outline" size={18} color={COLORS.primary} />
                  <Text style={bubbleStyles.imageActionText}>Save</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => onShareImage(message.imageUrl!)}
                  style={bubbleStyles.imageActionBtn}
                  activeOpacity={0.7}
                >
                  <Ionicons name="share-outline" size={18} color={COLORS.primary} />
                  <Text style={bubbleStyles.imageActionText}>Share</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
        {textContent.length > 0 && (
          <Text 
            style={bubbleStyles.messageText}
            selectable={true}
          >
            {textContent}
          </Text>
        )}
        {!isUser && textContent.length > 0 && (
          <TouchableOpacity
            onPress={() => onCopy(textContent)}
            style={bubbleStyles.copyBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="copy-outline" size={16} color="rgba(255,255,255,0.5)" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const bubbleStyles = StyleSheet.create({
  container: {
    marginVertical: 8,
    paddingHorizontal: 16,
  },
  userContainer: {
    alignItems: 'flex-end',
  },
  aiContainer: {
    alignItems: 'flex-start',
  },
  bubble: {
    maxWidth: MAX_BUBBLE_WIDTH,
    minWidth: 80,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
  },
  userBubble: {
    backgroundColor: 'rgba(0, 212, 255, 0.2)',
    borderBottomRightRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(0, 212, 255, 0.4)',
  },
  aiBubble: {
    backgroundColor: 'rgba(30, 50, 70, 0.9)',
    borderBottomLeftRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  messageText: {
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 24,
  },
  copyBtn: {
    marginTop: 8,
    alignSelf: 'flex-end',
    padding: 4,
  },
  image: {
    width: MAX_BUBBLE_WIDTH - 32,
    height: 200,
    borderRadius: 12,
    marginBottom: 8,
  },
  imageActions: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: 12,
    marginBottom: 8,
  },
  imageActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 212, 255, 0.12)',
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
    gap: 4,
  },
  imageActionText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '600',
  },
});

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
  const [isVoiceChatMode, setIsVoiceChatMode] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [showDrawer, setShowDrawer] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState(`session_${Date.now()}`);
  const [isRestoring, setIsRestoring] = useState(true);
  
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

  // Load saved messages and sessions from local storage on mount
  useEffect(() => {
    const restoreState = async () => {
      try {
        const savedMessages = await AsyncStorage.getItem('avm_current_messages');
        const savedSessionId = await AsyncStorage.getItem('avm_current_session_id');
        const savedSessions = await AsyncStorage.getItem('avm_chat_sessions');
        
        if (savedMessages) {
          const parsed = JSON.parse(savedMessages);
          if (parsed.length > 0) {
            setMessages(parsed);
          }
        }
        if (savedSessionId) {
          setCurrentSessionId(savedSessionId);
        }
        if (savedSessions) {
          const parsed = JSON.parse(savedSessions);
          setChatSessions(parsed.map((s: any) => ({ ...s, timestamp: new Date(s.timestamp) })));
        }
      } catch (e) {
        console.log('Could not restore chat state');
      } finally {
        setIsRestoring(false);
      }
    };
    restoreState();
  }, []);

  // Save messages whenever they change
  useEffect(() => {
    if (messages.length > 0) {
      AsyncStorage.setItem('avm_current_messages', JSON.stringify(messages));
      AsyncStorage.setItem('avm_current_session_id', currentSessionId);
    }
  }, [messages, currentSessionId]);

  // Save chat sessions whenever they change
  useEffect(() => {
    if (chatSessions.length > 0) {
      AsyncStorage.setItem('avm_chat_sessions', JSON.stringify(chatSessions));
    }
  }, [chatSessions]);

  // Load chat history from backend (supplement local data)
  useEffect(() => {
    const loadHistory = async () => {
      try {
        const data = await apiClient.getChatHistory();
        if (data.history && data.history.length > 0) {
          const sessions: ChatSession[] = data.history.map((h: any) => ({
            id: h.session_id,
            title: h.messages?.[0]?.content?.substring(0, 30) || 'Chat',
            preview: h.messages?.[0]?.content || '',
            timestamp: new Date(h.updated_at),
            messages: (h.messages || []).map((m: any, idx: number) => ({
              id: `${h.session_id}_${idx}`,
              role: m.role as 'user' | 'assistant',
              content: m.content,
            })),
          }));
          setChatSessions(prev => {
            // Merge: keep local sessions not in backend, add backend sessions
            const existingIds = new Set(prev.map(s => s.id));
            const newSessions = sessions.filter(s => !existingIds.has(s.id));
            return [...prev, ...newSessions];
          });
        }
      } catch (error) {
        console.log('Could not load chat history from server');
      }
    };
    loadHistory();
  }, []);

  // Drawer animation
  useEffect(() => {
    Animated.spring(drawerAnim, {
      toValue: showDrawer ? 0 : -SCREEN_WIDTH * 0.85,
      useNativeDriver: true,
      friction: 10,
      tension: 50,
    }).start();
  }, [showDrawer]);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 150);
  }, []);

  const generateChatTitle = useCallback((firstMessage: string) => {
    const words = firstMessage.split(' ').slice(0, 5).join(' ');
    return words.length > 30 ? words.substring(0, 30) + '...' : words;
  }, []);

  const getTimeAgo = useCallback((date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} min ago`;
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    return `${days} day${days > 1 ? 's' : ''} ago`;
  }, []);

  const handleCopy = useCallback(async (text: string) => {
    await Clipboard.setStringAsync(text);
    Alert.alert('Copied', 'Message copied to clipboard');
  }, []);

  const handleSaveImage = useCallback(async (imageUrl: string) => {
    try {
      if (Platform.OS === 'web') {
        // Web: open in new tab or trigger download
        const link = document.createElement('a');
        link.href = imageUrl;
        link.download = `avmai_image_${Date.now()}.png`;
        link.click();
        Alert.alert('Success', 'Image download started');
        return;
      }
      
      // Request permissions
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Needed', 'Please allow access to save images to your gallery.');
        return;
      }
      
      // Save base64 image to file system first
      const base64Data = imageUrl.replace(/^data:image\/\w+;base64,/, '');
      const fileUri = FileSystem.documentDirectory + `avmai_${Date.now()}.png`;
      await FileSystem.writeAsStringAsync(fileUri, base64Data, { encoding: FileSystem.EncodingType.Base64 });
      
      // Save to media library
      await MediaLibrary.saveToLibraryAsync(fileUri);
      Alert.alert('Saved', 'Image saved to your gallery');
    } catch (error) {
      console.error('Save image error:', error);
      Alert.alert('Error', 'Failed to save image. Please try again.');
    }
  }, []);

  const handleShareImage = useCallback(async (imageUrl: string) => {
    try {
      if (Platform.OS === 'web') {
        if (navigator.share) {
          await navigator.share({ title: 'AVM AI Image', text: 'Check out this AI-generated image!' });
        }
        return;
      }
      
      // Save to temp file first for sharing
      const base64Data = imageUrl.replace(/^data:image\/\w+;base64,/, '');
      const fileUri = FileSystem.cacheDirectory + `avmai_share_${Date.now()}.png`;
      await FileSystem.writeAsStringAsync(fileUri, base64Data, { encoding: FileSystem.EncodingType.Base64 });
      
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(fileUri, { mimeType: 'image/png', dialogTitle: 'Share AVM AI Image' });
      } else {
        Alert.alert('Sharing not available', 'Sharing is not available on this device.');
      }
    } catch (error) {
      console.error('Share image error:', error);
      Alert.alert('Error', 'Failed to share image.');
    }
  }, []);

  // Parse reminder from AI response
  const parseAndHandleReminder = useCallback(async (responseText: string) => {
    const reminderMatch = responseText.match(/\[REMINDER\](.*?)\[\/REMINDER\]/s);
    if (!reminderMatch) return responseText;
    
    try {
      const reminderData = JSON.parse(reminderMatch[1]);
      const cleanResponse = responseText.replace(/\[REMINDER\].*?\[\/REMINDER\]/s, '').trim();
      
      if (reminderData.suggested) {
        // AI is suggesting a reminder - show accept/decline
        Alert.alert(
          'Set Reminder?',
          `"${reminderData.task}" at ${new Date(reminderData.time).toLocaleString()}`,
          [
            { text: 'No Thanks', style: 'cancel' },
            {
              text: 'Set Reminder',
              onPress: () => scheduleReminder(reminderData.task, reminderData.time),
            },
          ]
        );
      } else {
        // User explicitly asked for a reminder
        await scheduleReminder(reminderData.task, reminderData.time);
      }
      
      return cleanResponse;
    } catch (e) {
      console.error('Parse reminder error:', e);
      return responseText.replace(/\[REMINDER\].*?\[\/REMINDER\]/s, '').trim();
    }
  }, []);

  const scheduleReminder = useCallback(async (task: string, time: string) => {
    try {
      // Save to backend (may fail if not authenticated - that's ok)
      try {
        await apiClient.createReminder(task, time);
      } catch (e) {
        console.log('Backend reminder save skipped (not authenticated)');
      }
      
      // Save to local storage for persistence
      try {
        const existingReminders = await AsyncStorage.getItem('avm_reminders');
        const reminders = existingReminders ? JSON.parse(existingReminders) : [];
        reminders.push({ reminder_id: `local_${Date.now()}`, task, reminder_time: time, created_at: new Date().toISOString() });
        await AsyncStorage.setItem('avm_reminders', JSON.stringify(reminders));
      } catch (e) {
        console.log('Local reminder save error:', e);
      }
      
      // Schedule local notification with correct trigger format
      const triggerDate = new Date(time);
      const now = new Date();
      const secondsUntil = Math.max(1, Math.floor((triggerDate.getTime() - now.getTime()) / 1000));
      
      if (secondsUntil > 0) {
        try {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: 'AVM AI Reminder',
              body: task,
              sound: true,
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
              seconds: secondsUntil,
            },
          });
        } catch (notifError) {
          console.log('Notification scheduling error:', notifError);
        }
      }
      
      Alert.alert('Reminder Set', `I'll remind you: "${task}" at ${triggerDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
    } catch (error) {
      console.error('Schedule reminder error:', error);
    }
  }, []);

  const handleSend = useCallback(async () => {
    const text = inputText.trim();
    if (!text && !selectedImage) return;
    if (isLoading) return;

    Keyboard.dismiss();
    
    const userMessage: Message = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: text || 'Analyze this image',
      imageUrl: selectedImage || undefined,
    };
    
    // Add user message immediately
    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    const imageToSend = selectedImage;
    setSelectedImage(null);
    setIsLoading(true);
    scrollToBottom();
    
    // Save to chat history
    if (messages.length === 0) {
      const newSession: ChatSession = {
        id: currentSessionId,
        title: generateChatTitle(text),
        preview: text,
        timestamp: new Date(),
        messages: [userMessage],
      };
      setChatSessions(prev => [newSession, ...prev]);
    }

    try {
      const isImageRequest = /generate|create|draw|make|design|paint|illustrate|picture of|image of/i.test(text) &&
        /image|picture|photo|illustration|art|drawing|portrait|landscape/i.test(text);

      let aiMessage: Message;

      if (isImageRequest && !imageToSend) {
        const response = await apiClient.generateImage(text, currentSessionId);
        aiMessage = {
          id: `ai_${Date.now()}`,
          role: 'assistant',
          content: response.success
            ? (response.description || 'Here\'s your generated image:')
            : 'I couldn\'t generate that image. Please try a different description.',
          imageUrl: response.success ? response.image_base64 : undefined,
        };
      } else {
        const imageBase64 = imageToSend?.replace(/^data:image\/\w+;base64,/, '');
        // Build conversation history for context memory
        const history = messages.map(m => ({ role: m.role, content: m.content }));
        const response = await apiClient.chat(text, currentSessionId, imageBase64, history);
        // Parse and handle any reminder in the response
        const cleanedResponse = await parseAndHandleReminder(response.response);
        aiMessage = {
          id: `ai_${Date.now()}`,
          role: 'assistant',
          content: cleanedResponse,
          // If user sent an image (for edit), show the original image alongside the response
          imageUrl: imageToSend || undefined,
        };

        // Speak response if not muted
        if (!isMuted && Platform.OS !== 'web' && response.response.length < 500) {
          Speech.speak(response.response, { 
            rate: 0.9, 
            pitch: 1.0, 
            language: 'en-US',
          });
        }
      }

      setMessages(prev => [...prev, aiMessage]);
      scrollToBottom();
    } catch (error) {
      console.error('Send error:', error);
      const errorMessage: Message = {
        id: `error_${Date.now()}`,
        role: 'assistant',
        content: 'Sorry, something went wrong. Please try again.',
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  }, [inputText, selectedImage, isLoading, currentSessionId, isMuted, messages.length, generateChatTitle, scrollToBottom]);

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
        Alert.alert('Error', 'Failed to start recording. Please check microphone permissions.');
      }
    }
  }, [isRecording, recording]);

  const handleVoiceChat = useCallback(async () => {
    if (isVoiceChatMode) {
      // Stop voice chat mode
      setIsVoiceChatMode(false);
      Speech.stop();
      if (isRecording && recording) {
        try {
          await recording.stopAndUnloadAsync();
        } catch (e) {}
        setRecording(null);
        setIsRecording(false);
      }
      return;
    }
    
    // Start voice chat mode
    setIsVoiceChatMode(true);
    
    if (Platform.OS === 'web') {
      Alert.alert('Voice Chat', 'Live voice chat works best on mobile devices. Use the mic button to record messages on web.');
      setIsVoiceChatMode(false);
      return;
    }
    
    // Start the voice chat recording loop
    try {
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording: newRec } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      setRecording(newRec);
      setIsRecording(true);
    } catch (error) {
      console.error('Voice chat start error:', error);
      Alert.alert('Error', 'Failed to start voice chat. Please check microphone permissions.');
      setIsVoiceChatMode(false);
    }
  }, [isVoiceChatMode, isRecording, recording]);

  // Voice chat: auto-send after recording stops, then auto-listen again
  const handleVoiceChatSend = useCallback(async (audioUri: string) => {
    try {
      const response = await fetch(audioUri);
      const blob = await response.blob();
      const reader = new FileReader();
      
      reader.onloadend = async () => {
        const base64 = (reader.result as string).split(',')[1];
        setIsLoading(true);
        
        try {
          // Transcribe
          const transcribeRes = await apiClient.transcribeAudio(base64);
          const transcribedText = transcribeRes.text;
          
          if (transcribedText && transcribedText.trim()) {
            // Add user message
            const userMsg: Message = {
              id: `user_${Date.now()}`,
              role: 'user',
              content: transcribedText,
            };
            setMessages(prev => [...prev, userMsg]);
            scrollToBottom();
            
            // Get AI response
            const history = messages.map(m => ({ role: m.role, content: m.content }));
            const chatRes = await apiClient.chat(transcribedText, currentSessionId, undefined, [...history, { role: 'user', content: transcribedText }]);
            
            const aiMsg: Message = {
              id: `ai_${Date.now()}`,
              role: 'assistant',
              content: chatRes.response,
            };
            setMessages(prev => [...prev, aiMsg]);
            scrollToBottom();
            
            // Speak the response
            if (chatRes.response.length < 500) {
              await new Promise<void>((resolve) => {
                Speech.speak(chatRes.response, {
                  rate: 0.9,
                  pitch: 1.0,
                  language: 'en-US',
                  onDone: () => resolve(),
                  onError: () => resolve(),
                });
                // Fallback timeout
                setTimeout(resolve, 15000);
              });
            }
          }
        } catch (error) {
          console.error('Voice chat send error:', error);
        } finally {
          setIsLoading(false);
          
          // Auto-restart recording if still in voice chat mode
          if (isVoiceChatMode) {
            try {
              await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
              const { recording: newRec } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
              setRecording(newRec);
              setIsRecording(true);
            } catch (e) {
              console.error('Auto-restart recording error:', e);
              setIsVoiceChatMode(false);
            }
          }
        }
      };
      reader.readAsDataURL(blob);
    } catch (error) {
      console.error('Voice chat process error:', error);
      setIsLoading(false);
    }
  }, [messages, currentSessionId, isVoiceChatMode, scrollToBottom]);

  // Handle stopping voice chat recording (tap to pause/send)
  const handleVoiceChatStop = useCallback(async () => {
    if (!isRecording || !recording) return;
    
    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);
      setIsRecording(false);
      
      if (uri && isVoiceChatMode) {
        await handleVoiceChatSend(uri);
      }
    } catch (error) {
      console.error('Voice chat stop error:', error);
      setIsRecording(false);
      setRecording(null);
    }
  }, [isRecording, recording, isVoiceChatMode, handleVoiceChatSend]);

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

  const handleNewChat = useCallback(async () => {
    // Save current chat to sessions before clearing
    if (messages.length > 0) {
      const existingSession = chatSessions.find(s => s.id === currentSessionId);
      if (!existingSession) {
        const newSession: ChatSession = {
          id: currentSessionId,
          title: generateChatTitle(messages[0]?.content || 'Chat'),
          preview: messages[0]?.content || '',
          timestamp: new Date(),
          messages: [...messages],
        };
        setChatSessions(prev => [newSession, ...prev]);
      } else {
        // Update existing session with latest messages
        setChatSessions(prev => prev.map(s => 
          s.id === currentSessionId ? { ...s, messages: [...messages] } : s
        ));
      }
    }
    
    // Clear current chat and start fresh
    const newSessionId = `session_${Date.now()}`;
    setMessages([]);
    setCurrentSessionId(newSessionId);
    await AsyncStorage.setItem('avm_current_messages', JSON.stringify([]));
    await AsyncStorage.setItem('avm_current_session_id', newSessionId);
    setShowDrawer(false);
  }, [messages, currentSessionId, chatSessions, generateChatTitle]);

  const loadChatSession = useCallback(async (session: ChatSession) => {
    // Save current chat first
    if (messages.length > 0) {
      const existingSession = chatSessions.find(s => s.id === currentSessionId);
      if (!existingSession) {
        const newSession: ChatSession = {
          id: currentSessionId,
          title: generateChatTitle(messages[0]?.content || 'Chat'),
          preview: messages[0]?.content || '',
          timestamp: new Date(),
          messages: [...messages],
        };
        setChatSessions(prev => [newSession, ...prev]);
      } else {
        setChatSessions(prev => prev.map(s => 
          s.id === currentSessionId ? { ...s, messages: [...messages] } : s
        ));
      }
    }
    
    // Load selected session
    setMessages(session.messages);
    setCurrentSessionId(session.id);
    await AsyncStorage.setItem('avm_current_messages', JSON.stringify(session.messages));
    await AsyncStorage.setItem('avm_current_session_id', session.id);
    setShowDrawer(false);
  }, [messages, currentSessionId, chatSessions, generateChatTitle]);

  const handleLogout = useCallback(async () => {
    await logout();
    router.replace('/');
  }, [logout, router]);

  const renderWelcome = () => (
    <View style={styles.welcomeContainer}>
      <AnimatedLogo size={100} showRings={true} showGlow={true} />
      <Text style={styles.welcomeTitle}>Hi {userName}!</Text>
      <Text style={styles.welcomeSubtitle}>Your intelligent assistant is ready to help</Text>
      <View style={styles.quickActions}>
        <TouchableOpacity 
          style={styles.quickAction} 
          onPress={() => setInputText('Hello! What can you do?')}
          activeOpacity={0.7}
        >
          <Text style={styles.quickActionText}>Ask me anything</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.quickAction} 
          onPress={() => setInputText('Generate an image of a beautiful sunset')}
          activeOpacity={0.7}
        >
          <Text style={styles.quickActionText}>Generate images</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.quickAction} 
          onPress={handleVoiceChat}
          activeOpacity={0.7}
        >
          <Text style={styles.quickActionText}>Voice chat</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderMessage = useCallback(({ item }: { item: Message }) => (
    <MessageBubble message={item} onCopy={handleCopy} onSaveImage={handleSaveImage} onShareImage={handleShareImage} />
  ), [handleCopy, handleSaveImage, handleShareImage]);

  const renderDrawer = () => (
    <Modal visible={showDrawer} transparent animationType="none">
      <TouchableOpacity style={styles.drawerOverlay} activeOpacity={1} onPress={() => setShowDrawer(false)}>
        <Animated.View style={[styles.drawer, { transform: [{ translateX: drawerAnim }] }]}>
          <TouchableOpacity activeOpacity={1} style={styles.drawerTouchable}>
            <View style={[styles.drawerContent, { paddingTop: insets.top + SPACING.md }]}>
              <TouchableOpacity style={styles.drawerClose} onPress={() => setShowDrawer(false)}>
                <Ionicons name="close" size={24} color={COLORS.primary} />
              </TouchableOpacity>

              <View style={styles.drawerUser}>
                <View style={styles.drawerAvatar}>
                  <Text style={styles.drawerAvatarText}>{userName[0]?.toUpperCase()}</Text>
                </View>
                <Text style={styles.drawerUserName}>{userName}</Text>
              </View>

              <TouchableOpacity style={styles.newChatButton} onPress={handleNewChat} activeOpacity={0.7}>
                <Ionicons name="add-circle" size={22} color={COLORS.primary} />
                <Text style={styles.newChatText}>New Chat</Text>
              </TouchableOpacity>

              <View style={styles.searchContainer}>
                <Ionicons name="search" size={18} color={COLORS.textMuted} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search chats..."
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>

              <Text style={styles.sectionLabel}>RECENT CHATS</Text>
              <ScrollView style={styles.chatHistoryList} showsVerticalScrollIndicator={false}>
                {chatSessions.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="chatbubbles-outline" size={40} color={COLORS.textMuted} />
                    <Text style={styles.emptyStateText}>No recent chats</Text>
                  </View>
                ) : (
                  chatSessions.map((session) => (
                    <TouchableOpacity 
                      key={session.id} 
                      style={styles.chatHistoryItem}
                      onPress={() => loadChatSession(session)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.chatHistoryIcon}>
                        <Ionicons name="chatbubble-outline" size={18} color={COLORS.primary} />
                      </View>
                      <View style={styles.chatHistoryInfo}>
                        <Text style={styles.chatHistoryTitle} numberOfLines={1}>{session.title}</Text>
                        <Text style={styles.chatHistoryTime}>{getTimeAgo(session.timestamp)}</Text>
                      </View>
                    </TouchableOpacity>
                  ))
                )}
              </ScrollView>

              <View style={[styles.drawerBottom, { paddingBottom: insets.bottom + SPACING.md }]}>
                <TouchableOpacity style={styles.drawerBottomItem} onPress={() => { setShowDrawer(false); router.push('/reminders'); }}>
                  <Ionicons name="alarm-outline" size={22} color={COLORS.primary} />
                  <Text style={styles.drawerBottomText}>Reminders</Text>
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
              <Text style={styles.headerTitle}>AVM AI</Text>
              <Text style={styles.headerSubtitle}>AVM GPT 7.2</Text>
            </View>
          </View>

          <TouchableOpacity onPress={() => router.push('/profile')} style={styles.headerButton}>
            <Ionicons name="person-outline" size={24} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        {/* Content */}
        {messages.length === 0 && !isRestoring ? (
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
            extraData={messages.length}
          />
        )}

        {/* Selected image preview */}
        {selectedImage && (
          <View style={styles.imagePreviewContainer}>
            <Image source={{ uri: selectedImage }} style={styles.imagePreview} />
            <TouchableOpacity style={styles.removeImage} onPress={() => setSelectedImage(null)}>
              <Ionicons name="close-circle" size={26} color={COLORS.error} />
            </TouchableOpacity>
          </View>
        )}

        {/* Voice Chat Mode Indicator */}
        {isVoiceChatMode && (
          <View style={styles.voiceChatIndicator}>
            <View style={[styles.voiceChatPulse, isRecording && styles.voiceChatPulseActive]}>
              <Ionicons name={isRecording ? 'mic' : 'ellipsis-horizontal'} size={24} color="#FFF" />
            </View>
            <View style={styles.voiceChatInfo}>
              <Text style={styles.voiceChatText}>
                {isRecording ? 'Listening...' : isLoading ? 'Thinking...' : 'Speaking...'}
              </Text>
              <Text style={styles.voiceChatSubtext}>
                {isRecording ? 'Tap Send to send message' : 'Wait for response'}
              </Text>
            </View>
            {isRecording && (
              <TouchableOpacity onPress={handleVoiceChatStop} style={styles.voiceChatSendBtn}>
                <Ionicons name="arrow-up" size={18} color="#FFF" />
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={handleVoiceChat} style={styles.voiceChatStop}>
              <Text style={styles.voiceChatStopText}>End</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Input bar */}
        <View style={[styles.inputBar, { paddingBottom: insets.bottom || SPACING.md }]}>
          <View style={styles.inputRow}>
            <TouchableOpacity style={styles.inputAction} onPress={handleCamera} activeOpacity={0.6}>
              <Ionicons name="images-outline" size={22} color={COLORS.primary} />
            </TouchableOpacity>
            
            {/* Voice Chat Button */}
            <TouchableOpacity 
              style={[styles.inputAction, isVoiceChatMode && styles.voiceChatActive]} 
              onPress={handleVoiceChat} 
              activeOpacity={0.6}
            >
              <Ionicons 
                name={isVoiceChatMode ? 'chatbubbles' : 'chatbubble-ellipses-outline'} 
                size={22} 
                color={isVoiceChatMode ? '#FFF' : COLORS.primary} 
              />
            </TouchableOpacity>

            <View style={styles.inputContainer}>
              <TextInput
                ref={inputRef}
                style={styles.input}
                placeholder="Message AVM AI..."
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
              activeOpacity={0.6}
            >
              <Ionicons
                name={isRecording ? 'stop' : 'mic-outline'}
                size={22}
                color={isRecording ? '#FFF' : COLORS.primary}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.sendButton, (!inputText.trim() && !selectedImage) && styles.sendButtonDisabled]}
              onPress={handleSend}
              disabled={(!inputText.trim() && !selectedImage) || isLoading}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-up" size={20} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>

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
  headerButton: { 
    width: 44, 
    height: 44, 
    justifyContent: 'center', 
    alignItems: 'center',
  },
  headerCenter: { flexDirection: 'row', alignItems: 'center' },
  headerLogo: { 
    width: 38, 
    height: 38, 
    borderRadius: 12, 
    marginRight: SPACING.sm,
  },
  headerTitle: { fontSize: FONTS.sizes.lg, fontWeight: '700', color: COLORS.textPrimary, letterSpacing: 1 },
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
    paddingVertical: SPACING.sm + 2,
    paddingHorizontal: SPACING.lg,
  },
  quickActionText: { color: COLORS.textPrimary, fontSize: FONTS.sizes.md },

  messagesList: { paddingVertical: SPACING.md, flexGrow: 1 },

  imagePreviewContainer: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm },
  imagePreview: { width: 80, height: 80, borderRadius: BORDER_RADIUS.md },
  removeImage: { position: 'absolute', top: 0, left: 64 },

  voiceChatIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
  },
  voiceChatPulse: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  voiceChatPulseActive: {
    backgroundColor: 'rgba(255,82,82,0.5)',
  },
  voiceChatInfo: { flex: 1, marginLeft: SPACING.md },
  voiceChatText: { color: '#FFF', fontSize: FONTS.sizes.md, fontWeight: '600' },
  voiceChatSubtext: { color: 'rgba(255,255,255,0.7)', fontSize: FONTS.sizes.xs, marginTop: 2 },
  voiceChatSendBtn: { 
    backgroundColor: 'rgba(255,255,255,0.25)', 
    width: 36, height: 36, borderRadius: 18, 
    justifyContent: 'center', alignItems: 'center',
    marginRight: SPACING.sm,
  },
  voiceChatStop: { backgroundColor: 'rgba(255,255,255,0.2)', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 12 },
  voiceChatStopText: { color: '#FFF', fontWeight: '600' },

  inputBar: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardBorder,
    backgroundColor: COLORS.backgroundGlass,
  },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: SPACING.xs },
  inputAction: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.inputBg,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
  },
  voiceChatActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  recordingActive: { 
    backgroundColor: COLORS.error,
    borderColor: COLORS.error,
  },
  inputContainer: {
    flex: 1,
    backgroundColor: COLORS.inputBg,
    borderRadius: BORDER_RADIUS.xxl,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    paddingHorizontal: SPACING.md,
    paddingVertical: Platform.OS === 'ios' ? SPACING.sm + 2 : 4,
    minHeight: 46,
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
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: { 
    backgroundColor: COLORS.inputBg,
  },

  // Drawer
  drawerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  drawer: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: SCREEN_WIDTH * 0.85,
    backgroundColor: COLORS.drawerBg,
    borderRightWidth: 1,
    borderRightColor: COLORS.cardBorder,
  },
  drawerTouchable: { flex: 1 },
  drawerContent: { flex: 1, paddingHorizontal: SPACING.md },
  drawerClose: { alignSelf: 'flex-start', padding: SPACING.sm },
  drawerUser: { flexDirection: 'row', alignItems: 'center', marginTop: SPACING.md, marginBottom: SPACING.lg },
  drawerAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.tealRing,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  drawerAvatarText: { fontSize: FONTS.sizes.xl, fontWeight: '700', color: COLORS.primary },
  drawerUserName: { fontSize: FONTS.sizes.lg, fontWeight: '600', color: COLORS.textPrimary },

  newChatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.cardBorderHighlight,
    borderRadius: BORDER_RADIUS.lg,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  newChatText: { fontSize: FONTS.sizes.md, fontWeight: '600', color: COLORS.primary, marginLeft: SPACING.sm },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.inputBg,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    marginBottom: SPACING.md,
  },
  searchInput: { flex: 1, marginLeft: SPACING.sm, color: COLORS.textPrimary, fontSize: FONTS.sizes.md },

  sectionLabel: { 
    fontSize: FONTS.sizes.xs, 
    fontWeight: '600', 
    color: COLORS.textMuted, 
    letterSpacing: 1,
    marginBottom: SPACING.sm,
    marginLeft: SPACING.xs,
  },

  chatHistoryList: { flex: 1 },
  emptyState: { alignItems: 'center', paddingVertical: SPACING.xxl },
  emptyStateText: { color: COLORS.textMuted, fontSize: FONTS.sizes.md, marginTop: SPACING.sm },
  
  chatHistoryItem: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  chatHistoryIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.inputBg,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  chatHistoryInfo: { flex: 1 },
  chatHistoryTitle: { fontSize: FONTS.sizes.md, fontWeight: '500', color: COLORS.textPrimary },
  chatHistoryTime: { fontSize: FONTS.sizes.xs, color: COLORS.textMuted, marginTop: 2 },

  drawerBottom: { borderTopWidth: 1, borderTopColor: COLORS.cardBorder, paddingTop: SPACING.md },
  drawerBottomItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: SPACING.sm + 2 },
  drawerBottomText: { fontSize: FONTS.sizes.md, color: COLORS.textPrimary, marginLeft: SPACING.md },
});
