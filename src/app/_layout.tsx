import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { useAuth } from '@/store/auth';
import { colors } from '@/theme';

const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.accent,
    background: colors.bg,
    card: colors.bg,
    text: colors.text,
    border: colors.border,
  },
};

export default function RootLayout() {
  const ready = useAuth((s) => s.ready);
  const loggedIn = useAuth((s) => !!s.client);

  useEffect(() => {
    useAuth.getState().restore();
  }, []);

  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  return (
    <ThemeProvider value={theme}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ animation: 'none' }} />
        <Stack.Protected guard={loggedIn} redirectTo="/login">
          <Stack.Screen name="(tabs)" options={{ animation: 'none' }} />
          <Stack.Screen name="player" options={{ presentation: 'modal' }} />
          <Stack.Screen name="queue" options={{ presentation: 'modal' }} />
        </Stack.Protected>
        <Stack.Protected guard={!loggedIn} redirectTo="/home">
          <Stack.Screen name="login" options={{ animation: 'none' }} />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}
