import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { C } from '@/constants/theme';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.navy,
        tabBarInactiveTintColor: '#A3A8B2',
        tabBarStyle: { backgroundColor: C.card, borderTopColor: C.line },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: '오늘',
          tabBarIcon: ({ color }) => <Ionicons name="today-outline" size={22} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="week"
        options={{
          title: '주간',
          tabBarIcon: ({ color }) => <Ionicons name="grid-outline" size={22} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="month"
        options={{
          title: '월간',
          tabBarIcon: ({ color }) => <Ionicons name="calendar-outline" size={22} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="todo"
        options={{
          title: '할 일',
          tabBarIcon: ({ color }) => <Ionicons name="checkbox-outline" size={22} color={color as string} />,
        }}
      />
    </Tabs>
  );
}
