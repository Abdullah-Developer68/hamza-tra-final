import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/ui/kit';
import { useLayout } from '@/ui/layout';
import { color, font } from '@/ui/theme';

const TABS: [string, string, IconName][] = [
  ['home', 'Home', 'home'],
  ['search', 'Search', 'search'],
  ['scan', 'Scan', 'scan'],
  ['saved', 'Saved', 'saved'],
  ['profile', 'Profile', 'profile'],
];

export default function TabLayout() {
  const { bottom } = useSafeAreaInsets();
  const { rail } = useLayout();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // A side rail keeps the full height on desktop and on phones held sideways.
        tabBarPosition: rail ? 'left' : 'bottom',
        tabBarVariant: rail ? 'material' : 'uikit',
        tabBarActiveTintColor: color.teal,
        tabBarInactiveTintColor: color.muted,
        tabBarLabelPosition: 'below-icon',
        tabBarLabelStyle: { fontFamily: font.medium, fontSize: 12 },
        tabBarStyle: rail
          ? { backgroundColor: color.card, borderRightColor: color.line }
          : { backgroundColor: color.card, borderTopColor: color.line, height: 62 + bottom, paddingTop: 5 },
      }}>
      {TABS.map(([name, title, icon]) => (
        <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color: tint }) => <Icon name={icon} size={24} tint={String(tint)} /> }} />
      ))}
    </Tabs>
  );
}
