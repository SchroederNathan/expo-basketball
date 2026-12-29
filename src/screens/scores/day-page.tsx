import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { FlatList, RefreshControl } from 'react-native';
import { useScoreboard } from '@/api/queries';
import { Notice } from '@/components/notice';
import { QueryFallback } from '@/components/query-fallback';
import { RefreshError } from '@/components/refresh-error';
import { longDateLabel, type IanaZone, type Ymd } from '@/domain/dates';
import type { League } from '@/domain/league';
import { useSplitLinks } from '@/navigation/split';
import { colors, space } from '@/theme';
import { ScoreRow } from './score-row';

type DayPageProps = {
  league: League;
  date: Ymd;
  zone: IanaZone;
  visible: boolean;
  width: number;
};

// One day of games. Neighbor pages mount beside the visible one, so their
// requests run as prefetches. Only the visible page polls.
export function DayPage({ league, date, zone, visible, width }: DayPageProps) {
  const scoreboard = useScoreboard({ league, date, zone, visible });
  const { state } = scoreboard;
  const focused = useIsFocused();
  const split = useSplitLinks();
  const first = state.kind === 'ready' ? state.data.games[0] : null;

  useEffect(() => {
    if (focused && visible && first && split && !split.selectedKey) {
      split.openInitial?.({ kind: 'game', ref: { league, id: first.id } });
    }
  }, [first, focused, league, split, visible]);

  return (
    <FlatList
      testID={`games-${date}`}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
      style={{ width }}
      contentContainerStyle={{ paddingBottom: space.sm }}
      contentInsetAdjustmentBehavior="automatic"
      data={state.kind === 'ready' ? state.data.games : []}
      keyExtractor={(game) => game.id}
      renderItem={({ item }) => <ScoreRow game={item} />}
      ListHeaderComponent={
        state.kind === 'ready' && state.refreshError ? (
          <RefreshError error={state.refreshError} onRetry={scoreboard.retry} />
        ) : undefined
      }
      ListEmptyComponent={
        state.kind === 'ready' ? (
          <Notice title={`No games on ${state.data.dateLabel || longDateLabel(date)}.`} />
        ) : (
          <QueryFallback state={state} subject="Scores" onRetry={scoreboard.retry} />
        )
      }
      refreshControl={
        <RefreshControl
          refreshing={scoreboard.refreshing}
          onRefresh={scoreboard.refresh}
          tintColor={colors.textTertiary}
        />
      }
    />
  );
}
