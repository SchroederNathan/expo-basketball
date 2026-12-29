import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { usePlayer } from '@/api/queries';
import type { GameLogRow, PlayerPage } from '@/api/schemas';
import { DisplayText } from '@/components/display-text';
import { Headshot } from '@/components/headshot';
import { InfoRows } from '@/components/info-rows';
import { InvalidLink } from '@/components/invalid-link';
import { QueryFallback } from '@/components/query-fallback';
import { RefreshError } from '@/components/refresh-error';
import { RowLink } from '@/components/row-link';
import { Screen } from '@/components/screen';
import { SectionLabel } from '@/components/section-label';
import { TeamLogo } from '@/components/team-logo';
import type { PlayerRef } from '@/domain/ids';
import type { League } from '@/domain/league';
import { useDetailInsets } from '@/navigation/detail-insets';
import { gameHref, parsePlayerParams, teamHref } from '@/navigation/hrefs';
import { DetailOptions, useDetailParams } from '@/navigation/split';
import { useCalendar } from '@/state/calendar';
import { colors, layout, radius, space, typography } from '@/theme';

const LOG_COLUMNS = [
  { key: 'min', label: 'MIN', spoken: 'minutes' },
  { key: 'pts', label: 'PTS', spoken: 'points' },
  { key: 'reb', label: 'REB', spoken: 'rebounds' },
  { key: 'ast', label: 'AST', spoken: 'assists' },
] as const satisfies readonly { key: keyof GameLogRow; label: string; spoken: string }[];

const statText = { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.7 } as const;
const gameText = { numberOfLines: 2, adjustsFontSizeToFit: true, minimumFontScale: 0.8 } as const;

function SeasonStats({ player }: { player: PlayerPage['player'] }) {
  if (player.stats.length === 0) return null;
  return (
    <>
      <SectionLabel>{player.season || 'Season stats'}</SectionLabel>
      <View style={styles.tiles}>
        {player.stats.map((stat, index) => (
          <View key={`${index}-${stat.label}`} style={styles.column}>
            <View
              accessible
              accessibilityLabel={`${stat.label} ${stat.value}${stat.rank ? `, ranked ${stat.rank}` : ''}`}
              style={styles.tile}
            >
              <DisplayText size={26} {...statText} style={{ color: colors.foreground }}>
                {stat.value || '–'}
              </DisplayText>
              <Text {...statText} style={typography.label}>{stat.label}</Text>
              {stat.rank ? <Text {...statText} style={styles.rank}>{stat.rank}</Text> : null}
            </View>
          </View>
        ))}
      </View>
    </>
  );
}

function GameLog({ league, games }: { league: League; games: readonly GameLogRow[] }) {
  if (games.length === 0) return null;
  return (
    <>
      <SectionLabel>Recent games</SectionLabel>
      <View style={styles.logHeader} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {LOG_COLUMNS.map((column) => (
          <Text key={column.key} style={[typography.label, styles.logCell]}>
            {column.label}
          </Text>
        ))}
      </View>
      {games.map((game) => (
        <RowLink
          key={game.id}
          testID={`log-${game.id}`}
          href={gameHref({ league, id: game.id })}
          accessibilityLabel={[
            `${game.dateLabel} ${game.opponent}`,
            game.result,
            ...LOG_COLUMNS.map((column) => `${game[column.key] || 'no'} ${column.spoken}`),
          ].join(', ')}
          style={styles.logRow}
        >
          <View style={styles.logGame}>
            <Text {...gameText} style={styles.opponent}>
              {[game.dateLabel, game.opponent].filter(Boolean).join(' ')}
            </Text>
            <Text {...gameText} style={[typography.caption, game.win && { color: colors.live }]}>
              {game.result}
            </Text>
          </View>
          {LOG_COLUMNS.map((column) => (
            <Text
              key={column.key}
              {...gameText}
              style={[styles.logCell, styles.stat, column.key === 'pts' && styles.points]}
            >
              {game[column.key] || '–'}
            </Text>
          ))}
        </RowLink>
      ))}
    </>
  );
}

function PlayerHeader({ league, player }: { league: League; player: PlayerPage['player'] }) {
  const meta = [player.team?.name, player.jersey, player.position].filter(Boolean).join(' · ');
  return (
    <View style={styles.header}>
      <Headshot uri={player.headshot} name={player.name} size={120} />
      <Text testID="player-name" accessibilityRole="header" selectable style={styles.name}>
        {player.name}
      </Text>
      {player.team ? (
        <RowLink
          testID="player-team"
          href={teamHref({ league, id: player.team.id })}
          accessibilityLabel={meta}
          style={styles.teamLink}
        >
          <TeamLogo uri={player.team.logo} abbr={player.team.abbr} size={18} />
          <Text style={styles.meta}>{meta}</Text>
        </RowLink>
      ) : meta ? (
        <Text style={styles.meta}>{meta}</Text>
      ) : null}
    </View>
  );
}

export function PlayerScreen() {
  const ref = parsePlayerParams(useDetailParams());
  if (ref === null) return <InvalidLink subject="player" />;
  return <PlayerDetail key={`${ref.league}:${ref.id}`} playerRef={ref} />;
}

function PlayerDetail({ playerRef }: { playerRef: PlayerRef }) {
  const { zone } = useCalendar();
  const { split, paddingTop, paddingBottom, contentInsetAdjustmentBehavior } = useDetailInsets();
  const player = usePlayer({ ref: playerRef, zone });
  const { state } = player;
  return (
    <Screen>
      <DetailOptions
        options={{ title: !split && state.kind === 'ready' ? state.data.player.name : '', headerTransparent: true }}
      />
      <ScrollView
        testID="player-scroll"
        contentInsetAdjustmentBehavior={contentInsetAdjustmentBehavior}
        contentContainerStyle={{ paddingTop, paddingBottom: space.xxxl + paddingBottom }}
        refreshControl={
          <RefreshControl
            refreshing={player.refreshing}
            onRefresh={player.refresh}
            tintColor={colors.textTertiary}
            progressViewOffset={paddingTop}
          />
        }
      >
        {state.kind === 'ready' ? (
          <>
            {state.refreshError ? <RefreshError error={state.refreshError} onRetry={player.retry} /> : null}
            <PlayerHeader league={playerRef.league} player={state.data.player} />
            <SeasonStats player={state.data.player} />
            <GameLog league={playerRef.league} games={state.data.games} />
            {state.data.player.bio.length > 0 ? (
              <>
                <SectionLabel>Bio</SectionLabel>
                <View style={{ paddingHorizontal: layout.screenPadding }}>
                  <InfoRows lines={state.data.player.bio} />
                </View>
              </>
            ) : null}
          </>
        ) : (
          <QueryFallback state={state} subject="This player" onRetry={player.retry} />
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: layout.screenPadding,
    paddingTop: 20,
  },
  name: {
    paddingTop: 6,
    color: colors.foreground,
    textAlign: 'center',
    fontSize: 26,
    fontWeight: '700',
  },
  teamLink: {
    minHeight: layout.minTouch,
    gap: 6,
    paddingHorizontal: 0,
    borderBottomWidth: 0,
  },
  meta: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '500',
    color: colors.textSecondary,
    textAlign: 'center',
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: space.sm,
    paddingHorizontal: layout.screenPadding - space.xs,
  },
  column: {
    width: '25%',
    paddingHorizontal: space.xs,
  },
  tile: {
    flexGrow: 1,
    gap: space.xxs,
    padding: 10,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    backgroundColor: 'rgba(255,255,255,0.05)',
    boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.08)',
  },
  rank: {
    color: colors.live,
    fontSize: 11,
    fontWeight: '600',
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: layout.screenPadding,
    minHeight: 24,
  },
  logRow: {
    marginHorizontal: layout.screenPadding,
    paddingHorizontal: 0,
    minHeight: 48,
    gap: 0,
  },
  logGame: {
    flex: 1,
    gap: space.xxs,
  },
  opponent: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.foreground,
  },
  logCell: {
    width: 36,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  stat: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  points: {
    fontWeight: '700',
    color: colors.text,
  },
});
