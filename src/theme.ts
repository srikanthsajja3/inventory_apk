import { Platform, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { moderateScale, normalize } from './utils/scaling';

export type ThemeMode = 'dark' | 'light';

export const DarkColors = {
  primary: '#D4AF37', // Gold
  background: '#291C0E', // Dark Brown
  surface: '#3D2B1A', // Deep Brown
  border: '#4A3520', // Rich Brown
  input: '#4A3520',
  muted: '#1A1108',
  text: {
    primary: '#FFFFFF',
    secondary: '#CCCCCC',
    muted: '#888888',
    black: '#000000',
  },
  status: {
    success: '#4CAF50',
    error: '#FF4444',
    info: '#D4AF37',
  },
};

export const LightColors = {
  primary: '#B8860B', // Rich Gold / DarkGoldenrod with strong contrast on white
  background: '#FFFFFF', // Pure White
  surface: '#FFFFFF', // Crisp White Surface
  border: '#000000', // Solid Black Border for clear framing and high contrast
  input: '#F8FAFC', // Soft light input background
  muted: '#E2E8F0',
  text: {
    primary: '#000000', // Crisp Black Text
    secondary: '#334155', // Dark Slate Gray
    muted: '#64748B', // Medium Slate
    black: '#000000',
  },
  status: {
    success: '#16A34A',
    error: '#DC2626',
    info: '#B8860B',
  },
};

export const getStoredThemeSync = (): ThemeMode => {
  if (typeof window !== 'undefined' && window.localStorage) {
    const stored = window.localStorage.getItem('app_theme');
    if (stored === 'light' || stored === 'dark') return stored;
  }
  return 'dark'; // Default to dark theme
};

const currentMode: ThemeMode = getStoredThemeSync();
const activeColors = currentMode === 'light' ? { ...LightColors } : { ...DarkColors };

export const Theme = {
  mode: currentMode,
  colors: activeColors,
  spacing: {
    xs: moderateScale(4),
    sm: moderateScale(8),
    md: moderateScale(16),
    lg: moderateScale(24),
    xl: moderateScale(32),
  },
  typography: {
    size: {
      xs: normalize(10),
      sm: normalize(12),
      md: normalize(14),
      lg: normalize(18),
      xl: normalize(24),
      xxl: normalize(32),
    },
  },
  radius: {
    sm: moderateScale(8),
    md: moderateScale(12),
    lg: moderateScale(24),
    xl: moderateScale(32),
  }
};

export const applyTheme = (mode: ThemeMode) => {
  Theme.mode = mode;
  Object.assign(Theme.colors, mode === 'light' ? LightColors : DarkColors);

  if (typeof document !== 'undefined') {
    const bg = mode === 'light' ? '#FFFFFF' : '#291C0E';
    if (document.documentElement) document.documentElement.style.backgroundColor = bg;
    if (document.body) document.body.style.backgroundColor = bg;
  }
};

// Immediately sync HTML/Body background on web to avoid flash
if (typeof document !== 'undefined') {
  const bg = currentMode === 'light' ? '#FFFFFF' : '#291C0E';
  if (document.documentElement) document.documentElement.style.backgroundColor = bg;
  if (document.body) document.body.style.backgroundColor = bg;
}

export const initTheme = async (): Promise<ThemeMode> => {
  let mode: ThemeMode = 'dark';
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = window.localStorage.getItem('app_theme');
      if (stored === 'light' || stored === 'dark') mode = stored;
    }
    const asyncStored = await AsyncStorage.getItem('app_theme');
    if (asyncStored === 'light' || asyncStored === 'dark') {
      mode = asyncStored;
    }
  } catch (e) {
    console.warn('Error reading theme from storage:', e);
  }
  applyTheme(mode);
  return mode;
};

export const toggleTheme = async () => {
  const nextMode: ThemeMode = Theme.mode === 'dark' ? 'light' : 'dark';
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem('app_theme', nextMode);
    }
    await AsyncStorage.setItem('app_theme', nextMode);
  } catch (e) {
    console.warn('Error saving theme:', e);
  }

  applyTheme(nextMode);

  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.location) {
      window.location.reload();
    }
  } else {
    // In React Native APK / Android
    try {
      const Updates = require('expo-updates');
      if (Updates.reloadAsync) {
        await Updates.reloadAsync();
        return;
      }
    } catch (err) {
      console.warn('Updates.reloadAsync error:', err);
    }
    Alert.alert(
      'Theme Updated',
      `Switched to ${nextMode.toUpperCase()} Theme. Please close and reopen the app to apply.`,
      [{ text: 'OK' }]
    );
  }
};

export const setTheme = async (newMode: ThemeMode) => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem('app_theme', newMode);
    }
    await AsyncStorage.setItem('app_theme', newMode);
  } catch (e) {
    console.warn('Error saving theme:', e);
  }

  applyTheme(newMode);

  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.location) {
      window.location.reload();
    }
  } else {
    try {
      const Updates = require('expo-updates');
      if (Updates.reloadAsync) {
        await Updates.reloadAsync();
        return;
      }
    } catch (err) {}
    Alert.alert(
      'Theme Updated',
      `Switched to ${newMode.toUpperCase()} Theme. Please close and reopen the app to apply.`,
      [{ text: 'OK' }]
    );
  }
};

export default Theme;
