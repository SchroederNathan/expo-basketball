import { Host, Picker } from '@expo/ui';
import SegmentedControl from '@expo/ui/community/segmented-control';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useStandings } from '@/api/queries';
import type { Standings } from '@/api/schemas';
import { leagueHeaderOptions } from '@/components/league-picker';
import { Notice } from '@/components/notice';
import { QueryFallback } from '@/components/query-fallback';
import { RefreshError } from '@/components/refresh-error';
import { Screen } from '@/components/screen';
import { StandingsTable } from '@/components/standings-table';
import type { League } from '@/domain/league';
import { groupLabel, groupsForView, resolveView, standingsViews, type StandingsView } from '@/domain/standings';
import { useCalendar } from '@/state/calendar';
import { setPreferredLeague, usePreferredLeague } from '@/state/preferences';
import { colors, layout, space, typography } from '@/theme';

type ViewPickerProps = {
  views: readonly StandingsView[];
  view: StandingsView;
  onChange: (key: string) => void;
};

function ViewPicker({ views, view, onChange }: ViewPickerProps) {
  if (views.length <= 1) return null;
  if (views.length <= 3) {
    return (
      <SegmentedControl
        values={views.map((entry) => entry.label)}
        selectedIndex={views.indexOf(view)}
        onChange={(event) => {
          const next = views[event.nativeEvent.selectedSegmentIndex];
          if (next) onChange(next.key);
        }}
        accessibilityLabel="Standings view"
      />
    );
  }
  return (
    <Host matchContents style={{ alignSelf: 'flex-start' }}>
      <Picker selectedValue={view.key} onValueChange={onChange} appearance="menu">
        {views.map((entry) => (
          <Picker.Item key={entry.key} label={entry.label} value={entry.key} />
        ))}
      </Picker>
    </Host>
  );
}

function Results({ league, table }: { league: League; table: Standings }) {
  const [choice, setChoice] = useState<string | null>(null);
  const views = standingsViews(table);
  const view = resolveView(views, choice);
  if (view === null) return <Notice title="No standings yet." />;
  const sections = groupsForView(table, view).map((group) => ({
    key: group.id,
    title: view.kind === 'divisions' ? groupLabel(group) : '',
    rows: group.rows,
  }));

  return (
    <>
      <View style={{ gap: space.sm, paddingHorizontal: layout.screenPadding, paddingVertical: 10 }}>
        <ViewPicker views={views} view={view} onChange={setChoice} />
        {table.season ? <Text style={typography.label}>{table.season}</Text> : null}
      </View>
      <StandingsTable league={league} sections={sections} />
    </>
  );
}

export function StandingsScreen() {
  const league = usePreferredLeague();
  const { zone } = useCalendar();
  const standings = useStandings({ league, zone });
  const { state } = standings;
  return (
    <Screen>
      <Stack.Screen
        options={{
          title: 'Standings',
          ...leagueHeaderOptions({ value: league, onChange: setPreferredLeague }),
        }}
      />
      <ScrollView
        testID="standings-scroll"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingBottom: space.xl }}
        refreshControl={
          <RefreshControl
            refreshing={standings.refreshing}
            onRefresh={standings.refresh}
            tintColor={colors.textTertiary}
          />
        }
      >
        {state.kind !== 'ready' ? (
          <QueryFallback state={state} subject="Standings" onRetry={standings.retry} />
        ) : (
          <>
            {state.refreshError ? <RefreshError error={state.refreshError} onRetry={standings.retry} /> : null}
            <Results key={league} league={league} table={state.data} />
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
