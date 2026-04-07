import { Stack } from 'expo-router';
import { LanguageProvider } from '../context/LanguageContext';

export default function RootLayout() {
  return (
    <LanguageProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
        <Stack.Screen name="face_registration" />
        <Stack.Screen name="face_verification" />
        <Stack.Screen name="vote" />
        <Stack.Screen name="vote-success" />
        <Stack.Screen name="register-success" />
      </Stack>
    </LanguageProvider>
  );
}
