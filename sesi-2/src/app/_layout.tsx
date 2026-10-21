import AntDesign from "@expo/vector-icons/AntDesign";
import { Tabs } from "expo-router";

const RootLayout = () => {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: "teal",
      }}
    >
      <Tabs.Screen name="index"
        options={{
          title: "Index",
          tabBarLabel: "Home",
          tabBarIcon: ({ color }) => (<AntDesign name="home" size={24} color={color as string} />),
        }}
      />

      <Tabs.Screen
        name="stack"
        options={{
          title: "Contact",
          headerShown: false,
          popToTopOnBlur: true,
          tabBarIcon: ({ color }) => (<AntDesign name="contacts" size={24} color={color as string} />),
        }}
      />

      <Tabs.Screen
        name="setting"
        options={{
          title: "Setting",
          tabBarIcon: ({ color }) => (<AntDesign name="setting" size={24} color={color as string} />),
        }}
      />
    </Tabs>
  );
};

export default RootLayout;
