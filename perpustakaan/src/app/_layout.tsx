import { palette } from "@/constants/theme";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AuthProvider } from "@/features/auth/AuthProvider";
import { FeedbackProvider } from "@/components/Feedback";

const RootLayout = () => (
  <FeedbackProvider>
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="auth" />
        <Stack.Screen name="user" />
        <Stack.Screen name="admin" />
      </Stack>
    </AuthProvider>
  </FeedbackProvider>
);

export default RootLayout;
