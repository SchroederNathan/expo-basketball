import { usePathname } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { paneLayout } from '@/navigation/pane-layout';
import { NativePaneLayoutContext } from '@/navigation/split';
import { colors } from '@/theme';
import { WindowRegionsView, type WindowRegions } from '../../../modules/window-regions/src/WindowRegionsView';

export default function TabsLayout() {
  const [regions, setRegions] = useState<WindowRegions | null>(null);
  const window = useWindowDimensions();
  const measured = regions ? paneLayout(regions) : null;
  const panes = measured ?? paneLayout(window);
  const detail = /^\/(game|team|player)\//.test(usePathname());
  return (
    <NativePaneLayoutContext value={measured}>
      <BasketballTabs hidden={detail && panes.kind === 'single'} />
      <WindowRegionsView onChange={setRegions} />
    </NativePaneLayoutContext>
  );
}

function BasketballTabs({ hidden }: { hidden: boolean }) {
  return (
    <NativeTabs tintColor={colors.accent} hidden={hidden}>
      <NativeTabs.Trigger name="(scores)" disableAutomaticContentInsets={process.env.EXPO_OS === 'ios'}>
        <NativeTabs.Trigger.Icon sf={{ default: 'basketball', selected: 'basketball.fill' }} md="sports_basketball" />
        <NativeTabs.Trigger.Label>Scores</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(teams)">
        <NativeTabs.Trigger.Icon sf={{ default: 'shield', selected: 'shield.fill' }} md="shield" />
        <NativeTabs.Trigger.Label>Teams</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(standings)">
        <NativeTabs.Trigger.Icon sf={{ default: 'chart.bar', selected: 'chart.bar.fill' }} md="bar_chart" />
        <NativeTabs.Trigger.Label>Standings</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(players)">
        <NativeTabs.Trigger.Icon sf={{ default: 'person', selected: 'person.fill' }} md="person" />
        <NativeTabs.Trigger.Label>Players</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="(search)">
        <NativeTabs.Trigger.Icon sf="magnifyingglass" md="search" />
        <NativeTabs.Trigger.Label>Search</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
