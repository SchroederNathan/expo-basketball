import { useIsFocused } from 'expo-router';
import { RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useTeam } from '@/api/queries';
import type { RosterPlayer, ScheduleGame, TeamPage } from '@/api/schemas';
import { DisplayText } from '@/components/display-text';
import { Headshot } from '@/components/headshot';
import { InvalidLink } from '@/components/invalid-link';
import { Notice } from '@/components/notice';
import { QueryFallback } from '@/components/query-fallback';
import { RefreshError } from '@/components/refresh-error';
import { RowLink } from '@/components/row-link';
import { Screen } from '@/components/screen';
import { SectionLabel } from '@/components/section-label';
import { TeamLogo } from '@/components/team-logo';
import type { TeamRef } from '@/domain/ids';
import type { League } from '@/domain/league';
import { useDetailInsets } from '@/navigation/detail-insets';
import { gameHref, parseTeamParams, playerHref } from '@/navigation/hrefs';
import { DetailOptions, useDetailParams } from '@/navigation/split';
import { GameCurtain } from '@/screens/game/curtain';
import { useCalendar } from '@/state/calendar';
import { colors, layout, space, typography } from '@/theme';

const AnimatedSectionList = Animated.createAnimatedComponent(SectionList<Row, Section>);

type Row =
  | { readonly kind: 'game'; readonly key: string; readonly game: ScheduleGame }
  | { readonly kind: 'player'; readonly key: string; readonly player: RosterPlayer };

type Section = { readonly key: string; readonly title: string; readonly data: readonly Row[] };

function pageSections(page: TeamPage): Section[] {
  const sections: Section[] = [
    {
      key: 'upcoming',
      title: 'Upcoming',
      data: page.upcoming.map((game): Row => ({ kind: 'game', key: `u-${game.id}`, game })),
    },
    {
      key: 'results',
      title: 'Results',
      data: page.results.map((game): Row => ({ kind: 'game', key: `r-${game.id}`, game })),
    },
    {
      key: 'roster',
      title: 'Roster',
      data: page.roster.map((player): Row => ({ kind: 'player', key: `p-${player.id}`, player })),
    },
  ];
  return sections.filter((section) => section.key === 'roster' || section.data.length > 0);
}

function scheduleLabel(game: ScheduleGame): string {
  const opponent = `${game.atVs === '@' ? 'at' : 'versus'} ${game.opponent.name || game.opponent.abbr}`;
  if (game.state === 'post') {
    const outcome = game.result === 'W' ? 'won' : game.result === 'L' ? 'lost' : 'final';
    return `${game.dateLabel}, ${opponent}, ${outcome} ${game.score}`;
  }
  return `${game.dateLabel}, ${opponent}, ${game.time || game.status}`;
}

const rowText = { numberOfLines: 2, adjustsFontSizeToFit: true, minimumFontScale: 0.85 } as const;

function ScheduleRow({ league, game }: { league: League; game: ScheduleGame }) {
  return (
    <RowLink
      testID={`sched-${game.id}`}
      href={gameHref({ league, id: game.id })}
      accessibilityLabel={scheduleLabel(game)}
      style={[styles.row, { minHeight: 48, gap: space.sm }]}
    >
      <Text {...rowText} style={[styles.meta, { width: 48 }]}>{game.dateLabel}</Text>
      <Text {...rowText} style={[styles.meta, { width: 20, textAlign: 'center' }]}>{game.atVs}</Text>
      <TeamLogo uri={game.opponent.logo} abbr={game.opponent.abbr} size={22} />
      <Text {...rowText} style={styles.opponent}>
        {game.opponent.name || game.opponent.abbr}
      </Text>
      {game.result ? (
        <Text style={[styles.result, { color: game.result === 'W' ? colors.live : colors.textTertiary }]}>
          {game.result}
        </Text>
      ) : null}
      <Text {...rowText} style={styles.score}>{game.score || game.time || game.status}</Text>
    </RowLink>
  );
}

function RosterRow({ league, player }: { league: League; player: RosterPlayer }) {
  const jersey = player.jersey && !player.jersey.startsWith('#') ? `#${player.jersey}` : player.jersey;
  const position = [jersey, player.position].filter(Boolean).join(' ');
  return (
    <RowLink
      testID={`roster-${player.id}`}
      href={playerHref({ league, id: player.id })}
      accessibilityLabel={[player.name, player.detail, position, player.injury ? `injury status ${player.injury}` : '']
        .filter(Boolean)
        .join(', ')}
      style={[styles.row, { minHeight: 60 }]}
    >
      <Headshot uri={player.headshot} name={player.name} size={40} />
      <View style={styles.playerText}>
        <Text {...rowText} style={styles.playerName}>{player.name}</Text>
        {player.detail ? <Text {...rowText} style={typography.caption}>{player.detail}</Text> : null}
      </View>
      <View style={styles.playerStatus}>
        {position ? <Text {...rowText} style={styles.standing}>{position}</Text> : null}
        {player.injury ? <Text {...rowText} style={styles.injury}>{player.injury}</Text> : null}
      </View>
    </RowLink>
  );
}

function TeamHeader({ page }: { page: TeamPage }) {
  const { team } = page;
  const splits = [team.home ? `Home ${team.home}` : '', team.road ? `Road ${team.road}` : '']
    .filter(Boolean)
    .join(' · ');
  return (
    <View style={styles.header}>
      <TeamLogo uri={team.logo} abbr={team.abbr} size={88} />
      <Text testID="team-name" accessibilityRole="header" selectable style={styles.teamName}>
        {team.fullName || team.name}
      </Text>
      {team.record ? (
        <DisplayText size={40} style={{ color: colors.foreground }} accessibilityLabel={`Record ${team.record}`}>
          {team.record}
        </DisplayText>
      ) : null}
      {team.standing ? <Text style={styles.standing}>{team.standing}</Text> : null}
      {splits ? <Text style={[typography.caption, { textAlign: 'center' }]}>{splits}</Text> : null}
    </View>
  );
}

export function TeamScreen() {
  const ref = parseTeamParams(useDetailParams());
  if (ref === null) return <InvalidLink subject="team" />;
  return <TeamDetail key={`${ref.league}:${ref.id}`} teamRef={ref} />;
}

function TeamDetail({ teamRef }: { teamRef: TeamRef }) {
  const { zone } = useCalendar();
  const { insetTop, paddingTop, paddingBottom, contentInsetAdjustmentBehavior } = useDetailInsets();
  const focused = useIsFocused();
  const team = useTeam({ ref: teamRef, zone });
  const { state } = team;
  const page = state.kind === 'ready' ? state.data : null;
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y + insetTop);
  });
  return (
    <Screen>
      <DetailOptions options={{ title: '', headerTransparent: true }} />
      <GameCurtain
        palette={page ? { kind: 'team', color: page.team.accent } : null}
        active={focused}
        scrollY={scrollY}
      />
      <AnimatedSectionList
        testID="team-scroll"
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={styles.list}
        contentInsetAdjustmentBehavior={contentInsetAdjustmentBehavior}
        sections={page ? pageSections(page) : []}
        keyExtractor={(row) => row.key}
        stickySectionHeadersEnabled={false}
        renderItem={({ item }) =>
          item.kind === 'game' ? (
            <ScheduleRow league={teamRef.league} game={item.game} />
          ) : (
            <RosterRow league={teamRef.league} player={item.player} />
          )
        }
        renderSectionHeader={({ section }) => <SectionLabel>{section.title}</SectionLabel>}
        ListHeaderComponent={
          <>
            {page ? <TeamHeader page={page} /> : null}
            {state.kind === 'ready' && state.refreshError ? (
              <RefreshError error={state.refreshError} onRetry={team.retry} />
            ) : null}
          </>
        }
        ListEmptyComponent={
          state.kind === 'ready' ? undefined : (
            <QueryFallback state={state} subject="This team" onRetry={team.retry} />
          )
        }
        renderSectionFooter={({ section }) =>
          section.key === 'roster' && section.data.length === 0 ? <Notice title="No roster available." /> : null
        }
        contentContainerStyle={{ paddingTop, paddingBottom: space.xxxl + paddingBottom }}
        refreshControl={
          <RefreshControl
            refreshing={team.refreshing}
            onRefresh={team.refresh}
            tintColor={colors.textTertiary}
            progressViewOffset={paddingTop}
          />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: layout.screenPadding,
    paddingTop: 20,
    paddingBottom: space.sm,
  },
  teamName: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.foreground,
    textAlign: 'center',
  },
  standing: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textSecondary,
    textAlign: 'center',
  },
  row: {
    marginHorizontal: layout.screenPadding,
    paddingHorizontal: 0,
    paddingVertical: 6,
  },
  meta: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textTertiary,
  },
  opponent: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: colors.foreground,
  },
  result: {
    fontSize: 14,
    fontWeight: '700',
  },
  score: {
    maxWidth: '32%',
    fontSize: 14,
    fontWeight: '500',
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
  playerText: {
    flex: 1,
    gap: space.xxs,
  },
  playerName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.foreground,
  },
  playerStatus: {
    alignItems: 'flex-end',
    maxWidth: '35%',
    gap: 3,
  },
  injury: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.live,
    textAlign: 'right',
  },
});
