import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Platform } from 'react-native';

const TabsLayout = () => {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#008069',
        tabBarInactiveTintColor: '#54656F',
        tabBarStyle: {
          height: Platform.OS === 'ios' ? 86 : 62,
          paddingTop: 6,
          paddingBottom: Platform.OS === 'ios' ? 28 : 8,
          backgroundColor: '#fff',
          borderTopColor: '#e9edef',
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Chat',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'chatbubbles' : 'chatbubbles-outline'} size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="status"
        options={{
          title: 'Updates',
          tabBarActiveTintColor: '#25d366',
          tabBarInactiveTintColor: '#8696a0',
          tabBarStyle: {
            height: Platform.OS === 'ios' ? 86 : 62,
            paddingTop: 6,
            paddingBottom: Platform.OS === 'ios' ? 28 : 8,
            backgroundColor: '#fff',
            borderTopColor: '#e9edef',
          },
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="record-circle-outline" size={23} color={color} />
          ),
        }}
      />
    </Tabs>
  );
};

export default TabsLayout;
