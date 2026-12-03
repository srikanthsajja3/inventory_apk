import { Platform, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { moderateScale, normalize } from './utils/scaling';

export type ThemeMode = 'dark' | 'light';

export const DarkColors = {
  primary: '#FAFAFA', // Pure Clean Stark White
  background: '#09090B', // Deep Clean Black Zinc
  surface: '#121215', // Modern Subtle Card Surface
  border: '#27272A', // Crisp Zinc-800 Border
  input: '#18181B', // Zinc-900 Input Background
  muted: '#18181B',
  text: {
    primary: '#FAFAFA', // Crisp White
    secondary: '#A1A1AA', // Zinc-400
    muted: '#71717A', // Zinc-500
    black: '#000000',
  },
  status: {
    success: '#10B981', // Clean Emerald
    error: '#EF4444', // Clean Rose Red
    info: '#3B82F6', // Modern Blue
  },
};

export const LightColors = {
  primary: '#18181B', // Stark Modern Black
  background: '#FFFFFF', // Pure Clean White
  surface: '#FAFAFA', // Subtle Off-White Card Surface
  border: '#E4E4E7', // Zinc-200 Clean Border
  input: '#F4F4F5', // Soft Clean Zinc
  muted: '#F4F4F5',
  text: {
    primary: '#09090B', // Zinc-950 Deep Black
    secondary: '#71717A', // Zinc-500
    muted: '#A1A1AA', // Zinc-400
    black: '#FFFFFF', // Inverse text on dark primary (#18181B) in light mode
  },
  status: {
    success: '#10B981', // Clean Emerald
    error: '#EF4444', // Clean Rose Red
    info: '#2563EB', // Modern Blue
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
    const bg = mode === 'light' ? LightColors.background : DarkColors.background;
    if (document.documentElement) {
      document.documentElement.style.backgroundColor = bg;
      if (mode === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
    if (document.body) {
      document.body.style.backgroundColor = bg;
    }
  }
};

// Immediately sync HTML/Body background on web to avoid flash
if (typeof document !== 'undefined') {
  const bg = currentMode === 'light' ? LightColors.background : DarkColors.background;
  if (document.documentElement) {
    document.documentElement.style.backgroundColor = bg;
    if (currentMode === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }
  if (document.body) {
    document.body.style.backgroundColor = bg;
  }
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
