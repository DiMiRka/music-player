import { Stack } from 'expo-router';
import { colors } from '@/theme';

export function TabStack() {
  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: colors.bg },
        headerTransparent: true,
        headerTitle: '',
        headerTintColor: colors.text,
        headerBackButtonDisplayMode: 'minimal',
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
    </Stack>
  );
}
