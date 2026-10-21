import { Stack } from 'expo-router';

const RootLayout = () => {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="chat/[id]" />
      <Stack.Screen name="status/[id]" options={{ animation: 'fade' }} />
      <Stack.Screen name="contacts" options={{ animation: 'slide_from_right' }} />
    </Stack>
  );
};

export default RootLayout;
