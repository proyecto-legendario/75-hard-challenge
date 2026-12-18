import { Tabs } from 'expo-router';

import { Icon } from '@/components';
import { useI18n } from '@/i18n';
import { useTheme } from '@/theme';

export default function TabsLayout() {
  const theme = useTheme();
  const { t } = useI18n();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.accent,
        tabBarInactiveTintColor: theme.colors.textSubtle,
        tabBarStyle: {
          backgroundColor: theme.colors.background,
          borderTopColor: theme.colors.border,
        },
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen
        name="today"
        options={{
          title: t('tabs.today'),
          tabBarIcon: ({ focused }) => (
            <Icon name="checkmark.circle.fill" color={focused ? 'accent' : 'textSubtle'} />
          ),
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: t('tabs.progress'),
          tabBarIcon: ({ focused }) => (
            <Icon name="square.grid.3x3.fill" color={focused ? 'accent' : 'textSubtle'} />
          ),
        }}
      />
      <Tabs.Screen
        name="photos"
        options={{
          title: t('tabs.photos'),
          tabBarIcon: ({ focused }) => (
            <Icon name="photo.stack.fill" color={focused ? 'accent' : 'textSubtle'} />
          ),
        }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: t('tabs.library'),
          tabBarIcon: ({ focused }) => (
            <Icon name="book.closed.fill" color={focused ? 'accent' : 'textSubtle'} />
          ),
        }}
      />
      <Tabs.Screen
        name="exercise"
        options={{
          title: t('exercise.title'),
          tabBarIcon: ({ focused }) => (
            <Icon name="figure.mixed.cardio" color={focused ? 'accent' : 'textSubtle'} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t('tabs.settings'),
          tabBarIcon: ({ focused }) => (
            <Icon name="gearshape.fill" color={focused ? 'accent' : 'textSubtle'} />
          ),
        }}
      />
    </Tabs>
  );
}
