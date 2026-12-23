import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { Platform } from 'react-native';
import { C } from '@/constants/theme';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.navy,
        tabBarInactiveTintColor: '#A3A8B2',
        tabBarStyle: {
          backgroundColor: C.card,
          borderTopColor: C.line,
          // 링크(웹) 버전: 아래 글자가 잘리지 않게 높이 확보 (아이폰 홈 막대 자리 포함)
          ...(Platform.OS === 'web' ? { height: 'calc(64px + env(safe-area-inset-bottom))' as unknown as number, paddingBottom: 'calc(6px + env(safe-area-inset-bottom))' as unknown as number, paddingTop: 6 } : null),
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', lineHeight: 14, flexShrink: 0 },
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
      <Tabs.Screen
        name="etsy"
        options={{
          title: '엣시',
          tabBarIcon: ({ color }) => <Ionicons name="storefront-outline" size={22} color={color as string} />,
        }}
      />
    </Tabs>
  );
}
