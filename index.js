import { registerRootComponent } from 'expo';
import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator, StatusBar } from 'react-native';
import { initTheme, Theme } from './src/theme';

function AppRoot() {
  const [isThemeReady, setIsThemeReady] = useState(false);

  useEffect(() => {
    initTheme().finally(() => {
      setIsThemeReady(true);
    });
  }, []);

  if (!isThemeReady) {
    return (
      <View style={{ flex: 1, backgroundColor: Theme.colors.background, justifyContent: 'center', alignItems: 'center' }}>
        <StatusBar barStyle={Theme.mode === 'light' ? 'dark-content' : 'light-content'} />
        <ActivityIndicator size="large" color={Theme.colors.primary} />
      </View>
    );
  }

  const App = require('./App').default;
  return <App />;
}

registerRootComponent(AppRoot);
