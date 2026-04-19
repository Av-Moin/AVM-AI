import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const API_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || 
               process.env.EXPO_PUBLIC_BACKEND_URL || 
               'https://av-voice-chat.preview.emergentagent.com';

interface User {
  user_id: string;
  email: string;
  name: string;
  picture?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: () => void;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  processSessionId: (sessionId: string) => Promise<boolean>;
  updateUser: (updates: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionToken, setSessionToken] = useState<string | null>(null);

  const checkAuth = useCallback(async () => {
    try {
      // Check for stored session token
      const storedToken = await AsyncStorage.getItem('session_token');
      
      if (!storedToken) {
        setIsLoading(false);
        return;
      }

      // Check if it's an Apple Sign-In token (starts with "apple_")
      if (storedToken.startsWith('apple_')) {
        // Restore Apple user from local storage
        const appleName = await AsyncStorage.getItem('apple_user_name') || 'Apple User';
        const appleEmail = await AsyncStorage.getItem('apple_user_email') || 'Apple ID';
        setUser({
          user_id: storedToken,
          name: appleName,
          email: appleEmail,
        });
        setSessionToken(storedToken);
        setIsLoading(false);
        return;
      }

      // Verify with backend (Google/Emergent auth)
      const response = await fetch(`${API_URL}/api/auth/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${storedToken}`,
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });

      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
        setSessionToken(storedToken);
      } else {
        // Clear invalid session
        await AsyncStorage.removeItem('session_token');
        setUser(null);
        setSessionToken(null);
      }
    } catch (error) {
      console.error('Auth check error:', error);
      // On network error, try to restore from local storage
      const storedToken = await AsyncStorage.getItem('session_token');
      if (storedToken?.startsWith('apple_')) {
        const appleName = await AsyncStorage.getItem('apple_user_name') || 'Apple User';
        const appleEmail = await AsyncStorage.getItem('apple_user_email') || 'Apple ID';
        setUser({ user_id: storedToken, name: appleName, email: appleEmail });
        setSessionToken(storedToken);
      } else {
        setUser(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const processSessionId = useCallback(async (sessionId: string): Promise<boolean> => {
    try {
      setIsLoading(true);
      
      const response = await fetch(`${API_URL}/api/auth/session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ session_id: sessionId }),
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        
        // Store session token
        if (data.session_token) {
          await AsyncStorage.setItem('session_token', data.session_token);
          setSessionToken(data.session_token);
        }
        
        if (data.user) {
          setUser(data.user);
        }
        
        return true;
      } else {
        console.error('Session exchange failed');
        return false;
      }
    } catch (error) {
      console.error('Process session error:', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback(() => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    if (Platform.OS === 'web') {
      const redirectUrl = window.location.origin + '/home';
      window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
    } else {
      // For native, use the API_URL which comes from env
      const redirectUrl = `${API_URL}/home`;
      const authUrl = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
      // This will be handled in the login screen
      return authUrl;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem('session_token');
      
      await fetch(`${API_URL}/api/auth/logout`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });
      
      await AsyncStorage.removeItem('session_token');
      setUser(null);
      setSessionToken(null);
    } catch (error) {
      console.error('Logout error:', error);
      // Still clear local state even if API fails
      await AsyncStorage.removeItem('session_token');
      setUser(null);
      setSessionToken(null);
    }
  }, []);

  const updateUser = useCallback((updates: Partial<User>) => {
    setUser(prev => prev ? { ...prev, ...updates } : null);
  }, []);

  useEffect(() => {
    // Check for session_id in URL hash (web only)
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const hash = window.location.hash;
      if (hash.includes('session_id=')) {
        // Let the callback handler deal with it
        setIsLoading(false);
        return;
      }
    }
    
    checkAuth();
  }, [checkAuth]);

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    logout,
    checkAuth,
    processSessionId,
    updateUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
