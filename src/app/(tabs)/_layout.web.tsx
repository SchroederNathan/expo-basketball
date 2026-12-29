import { Tabs, usePathname } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useWindowDimensions } from 'react-native';
import { SPLIT_MIN_WIDTH } from '@/navigation/pane-layout';
import { colors } from '@/theme';

const tabs = [
  { name: '(scores)', title: 'Scores', icon: 'sports_basketball' },
  { name: '(teams)', title: 'Teams', icon: 'shield' },
  { name: '(standings)', title: 'Standings', icon: 'bar_chart' },
  { name: '(players)', title: 'Players', icon: 'person' },
  { name: '(search)', title: 'Search', icon: 'search' },
] as const;

// NativeTabs on web overlays the calendar and ignores the hidden prop.
export default function WebTabsLayout() {
  const { width } = useWindowDimensions();
  const detail = /^\/(game|team|player)\//.test(usePathname());
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarStyle: detail && width < SPLIT_MIN_WIDTH ? { display: 'none' } : undefined,
      }}
    >
      {tabs.map(({ name, title, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color, size }) => <SymbolView name={{ web: icon }} tintColor={color} size={size} />,
          }}
        />
      ))}
    </Tabs>
  );
}
