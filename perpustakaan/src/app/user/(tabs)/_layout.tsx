import { palette } from "@/constants/theme";
import AntDesign from "@expo/vector-icons/AntDesign";
import { Tabs } from "expo-router";
import { Platform } from "react-native";

const UserTabs = () => (
  <Tabs
    screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: palette.white,
      tabBarInactiveTintColor: palette.blueLight,
      tabBarStyle: {
        height: Platform.OS === "ios" ? 86 : 64,
        paddingTop: 6,
        paddingBottom: Platform.OS === "ios" ? 28 : 8,
        backgroundColor: palette.navy,
        borderTopColor: palette.deepBlue,
      },
      tabBarLabelStyle: { fontSize: 12, fontWeight: "600" },
    }}
  >
    <Tabs.Screen
      name="home"
      options={{ title: "Beranda", tabBarIcon: ({ color }) => <AntDesign name="home" size={22} color={typeof color === "string" ? color : palette.primary} /> }}
    />
    <Tabs.Screen
      name="catalog"
      options={{ title: "Katalog", tabBarIcon: ({ color }) => <AntDesign name="book" size={22} color={typeof color === "string" ? color : palette.primary} /> }}
    />
    <Tabs.Screen
      name="history"
      options={{
        title: "Riwayat",
        tabBarIcon: ({ color }) => <AntDesign name="profile" size={22} color={typeof color === "string" ? color : palette.primary} />,
      }}
    />
    <Tabs.Screen
      name="account"
      options={{ title: "Akun", tabBarIcon: ({ color }) => <AntDesign name="user" size={22} color={typeof color === "string" ? color : palette.primary} /> }}
    />
  </Tabs>
);

export default UserTabs;
