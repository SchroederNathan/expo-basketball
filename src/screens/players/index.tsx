import { Stack } from 'expo-router';
import { useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { useLeaders } from '@/api/queries';
import type { LeaderRow as LeaderRowData } from '@/api/schemas';
import { Chip } from '@/components/chip';
import { DisplayText } from '@/components/display-text';
import { Headshot } from '@/components/headshot';
import { leagueHeaderOptions } from '@/components/league-picker';
import { Notice } from '@/components/notice';
import { QueryFallback } from '@/components/query-fallback';
import { RefreshError } from '@/components/refresh-error';
import { RowLink } from '@/components/row-link';
import { Screen } from '@/components/screen';
import { TeamLogo } from '@/components/team-logo';
import {
  DEFAULT_LEADER_STAT,
  LEADER_STAT_LABELS,
  LEADER_STATS,
  type LeaderStat,
} from '@/domain/leaders';
import type { League } from '@/domain/league';
import { playerHref } from '@/navigation/hrefs';
import { setPreferredLeague, usePreferredLeague } from '@/state/preferences';
import { colors, layout, space, typography } from '@/theme';

function LeaderRow({ league, row, statLabel }: { league: League; row: LeaderRowData; statLabel: string }) {
  const team = [row.team, row.position].filter(Boolean).join(' · ');
  return (
    <RowLink
      href={playerHref({ league, id: row.id })}
      testID={`player-${row.id}`}
      accessibilityLabel={`${row.rank}. ${row.name}, ${team}, ${row.value} ${statLabel}`}
      style={{ minHeight: 64 }}
    >
      <Text numberOfLines={1} adjustsFontSizeToFit style={[typography.footnote, { width: 20, textAlign: 'center' }]}>
        {row.rank}
      </Text>
      <Headshot uri={row.headshot} name={row.name} size={44} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text numberOfLines={1} style={{ fontSize: 15, fontWeight: '600', color: colors.text }}>
          {row.name}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <TeamLogo uri={row.teamLogo} abbr={row.team} size={14} />
          <Text numberOfLines={1} style={{ flexShrink: 1, fontSize: 12, color: colors.textTertiary }}>{team}</Text>
        </View>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <DisplayText size={26}>{row.value}</DisplayText>
        <Text style={typography.label}>{statLabel}</Text>
      </View>
    </RowLink>
  );
}

function LeaderList({ league }: { league: League }) {
  const [stat, setStat] = useState<LeaderStat>(DEFAULT_LEADER_STAT);
  const leaders = useLeaders({ league, stat });
  const { state } = leaders;
  const data = state.kind === 'ready' ? state.data : null;
  const statLabel = data?.label || LEADER_STAT_LABELS[stat];
  return (
    <FlatList
      testID="players-scroll"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingBottom: space.xl }}
      data={data?.players ?? []}
      keyExtractor={(row) => row.id}
      renderItem={({ item }) => <LeaderRow league={league} row={item} statLabel={statLabel} />}
      ListHeaderComponent={
        <>
          <View style={{ flexDirection: 'row', gap: 6, paddingHorizontal: layout.screenPadding, paddingVertical: 10 }}>
            {LEADER_STATS.map((entry) => (
              <Chip
                key={entry}
                testID={`stat-${entry}`}
                label={LEADER_STAT_LABELS[entry]}
                selected={stat === entry}
                onPress={() => setStat(entry)}
              />
            ))}
          </View>
          {data?.season ? (
            <Text accessibilityRole="header" style={[typography.label, { paddingHorizontal: 18, paddingVertical: 6 }]}>
              {`${data.season} leaders`}
            </Text>
          ) : null}
          {state.kind === 'ready' && state.refreshError ? (
            <RefreshError error={state.refreshError} onRetry={leaders.retry} />
          ) : null}
        </>
      }
      ListEmptyComponent={
        state.kind === 'ready' ? (
          <Notice title="No leaders yet." />
        ) : (
          <QueryFallback state={state} subject="Leaders" onRetry={leaders.retry} />
        )
      }
      refreshControl={
        <RefreshControl refreshing={leaders.refreshing} onRefresh={leaders.refresh} tintColor={colors.textTertiary} />
      }
    />
  );
}

export function PlayersScreen() {
  const league = usePreferredLeague();
  return (
    <Screen>
      <Stack.Screen
        options={{
          title: 'Players',
          ...leagueHeaderOptions({ value: league, onChange: setPreferredLeague }),
        }}
      />
      <LeaderList key={league} league={league} />
    </Screen>
  );
}
