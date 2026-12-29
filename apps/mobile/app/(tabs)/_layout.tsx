import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { TNM_COLORS, t } from '@tnm/shared';
import { useAuth } from '@/context/AuthContext';

export default function TabsLayout() {
  const { language } = useAuth();

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: TNM_COLORS.primaryEmerald },
        headerTintColor: TNM_COLORS.warmIvory,
        headerTitleStyle: { fontWeight: '700', fontSize: 17 },
        tabBarActiveTintColor: TNM_COLORS.primaryEmerald,
        tabBarInactiveTintColor: TNM_COLORS.secondaryText,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: TNM_COLORS.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t(language, 'navHome'),
          tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="practice"
        options={{
          title: t(language, 'navPractice'),
          tabBarIcon: ({ color, size }) => <Ionicons name="moon-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="learning"
        options={{
          title: t(language, 'navLearning'),
          tabBarIcon: ({ color, size }) => <Ionicons name="book-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="meetings"
        options={{
          title: t(language, 'navMeetings'),
          tabBarIcon: ({ color, size }) => <Ionicons name="videocam-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t(language, 'navProfile'),
          tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}
