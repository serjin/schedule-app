import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ScheduleProvider } from '@/store/ScheduleContext';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ScheduleProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="event" options={{ presentation: 'modal' }} />
        </Stack>
      </ScheduleProvider>
    </SafeAreaProvider>
  );
}
