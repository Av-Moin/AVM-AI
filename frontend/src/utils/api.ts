import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const API_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || 
               process.env.EXPO_PUBLIC_BACKEND_URL || 
               'https://av-voice-chat.preview.emergentagent.com';

class ApiClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = `${API_URL}/api`;
  }

  private async getHeaders(): Promise<Record<string, string>> {
    const token = await AsyncStorage.getItem('session_token');
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    return headers;
  }

  async chat(message: string, sessionId?: string, imageBase64?: string, history?: Array<{role: string; content: string}>) {
    const headers = await this.getHeaders();
    
    const response = await fetch(`${this.baseUrl}/chat`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        message,
        session_id: sessionId,
        image_base64: imageBase64,
        history: history || [],
      }),
      credentials: 'include',
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || 'Chat request failed');
    }

    return response.json();
  }

  async generateImage(prompt: string, sessionId?: string) {
    const headers = await this.getHeaders();
    
    const response = await fetch(`${this.baseUrl}/generate-image`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        prompt,
        session_id: sessionId,
      }),
      credentials: 'include',
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || 'Image generation failed');
    }

    return response.json();
  }

  async transcribeAudio(audioBase64: string) {
    const headers = await this.getHeaders();
    
    const response = await fetch(`${this.baseUrl}/transcribe-base64`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        audio_base64: audioBase64,
      }),
      credentials: 'include',
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || 'Transcription failed');
    }

    return response.json();
  }

  async getChatHistory() {
    const headers = await this.getHeaders();
    
    const response = await fetch(`${this.baseUrl}/chat/history`, {
      method: 'GET',
      headers,
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('Failed to get chat history');
    }

    return response.json();
  }

  async updateProfile(name: string) {
    const headers = await this.getHeaders();
    
    const response = await fetch(`${this.baseUrl}/auth/update-profile`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ name }),
      credentials: 'include',
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || 'Failed to update profile');
    }

    return response.json();
  }

  async getReminders() {
    const headers = await this.getHeaders();
    const response = await fetch(`${this.baseUrl}/reminders`, {
      method: 'GET',
      headers,
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to get reminders');
    return response.json();
  }

  async createReminder(task: string, reminderTime: string) {
    const headers = await this.getHeaders();
    const response = await fetch(`${this.baseUrl}/reminders`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ task, reminder_time: reminderTime }),
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to create reminder');
    return response.json();
  }

  async deleteReminder(reminderId: string) {
    const headers = await this.getHeaders();
    const response = await fetch(`${this.baseUrl}/reminders/${reminderId}`, {
      method: 'DELETE',
      headers,
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to delete reminder');
    return response.json();
  }
}

export const apiClient = new ApiClient();
export default apiClient;
