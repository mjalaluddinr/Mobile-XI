import { appStyles } from "@/constants/app-styles";
import { SafeAreaView } from "react-native-safe-area-context";
import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";

export const Page = ({
  children,
  scroll = true,
  topSafeArea = true,
}: {
  children: ReactNode;
  scroll?: boolean;
  topSafeArea?: boolean;
}) => (
  <SafeAreaView
    style={appStyles.page}
    edges={topSafeArea ? ["top", "left", "right"] : ["left", "right"]}
  >
    {scroll ? (
      <ScrollView
        contentContainerStyle={appStyles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    ) : (
      <View style={[appStyles.content, { flex: 1 }]}>{children}</View>
    )}
  </SafeAreaView>
);
