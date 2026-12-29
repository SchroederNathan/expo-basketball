import { StyleSheet, Text, View } from 'react-native';
import type { Game, GameSide } from '@/api/schemas';
import { DisplayText } from '@/components/display-text';
import { RowLink } from '@/components/row-link';
import { TeamLogo } from '@/components/team-logo';
import { teamHref } from '@/navigation/hrefs';
import { colors, space } from '@/theme';

function TeamColumn({ side, game }: { side: GameSide; game: Game }) {
  const content = (
    <>
      <TeamLogo uri={side.logo} abbr={side.abbr} size={44} />
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        style={[styles.abbr, side.leading || game.state === 'pre' ? { color: colors.text } : null]}
      >
        {side.abbr}
      </Text>
      {side.record ? (
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.detail}>
          {side.record}
        </Text>
      ) : null}
    </>
  );
  if (side.id === null) return <View style={styles.team}>{content}</View>;
  return (
    <RowLink
      href={teamHref({ league: game.league, id: side.id })}
      accessibilityLabel={[side.fullName || side.name, side.record].filter(Boolean).join(', ')}
      testID={`hero-team-${side.id}`}
      style={styles.team}
    >
      {content}
    </RowLink>
  );
}

function Score({ game, side }: { game: Game; side: 'away' | 'home' }) {
  const opponent = side === 'away' ? game.home : game.away;
  return (
    <DisplayText
      size={56}
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.55}
      tone={opponent.leading && !game[side].leading ? 'muted' : 'primary'}
      style={{ flex: 1, textAlign: side === 'away' ? 'right' : 'left', fontVariant: ['tabular-nums'] }}
    >
      {game[side].score}
    </DisplayText>
  );
}

export function GameHero({ game }: { game: Game }) {
  const pregame = game.state === 'pre';
  const scores = pregame ? '' : `${game.away.name} ${game.away.score}, ${game.home.name} ${game.home.score}`;
  return (
    <View style={styles.matchup}>
      <TeamColumn side={game.away} game={game} />
      <View
        style={styles.center}
        accessible
        accessibilityRole="header"
        accessibilityLabel={[scores, game.status, game.detail].filter(Boolean).join(', ')}
      >
        {pregame ? (
          <DisplayText
            size={48}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.55}
            style={{ color: colors.foreground, fontVariant: ['tabular-nums'] }}
          >
            {game.status}
          </DisplayText>
        ) : (
          <>
            <View style={styles.scores}>
              <Score game={game} side="away" />
              <View style={styles.dash} />
              <Score game={game} side="home" />
            </View>
            <Text testID="game-status" style={[styles.status, game.state === 'in' ? { color: colors.live } : null]}>
              {game.status}
            </Text>
          </>
        )}
        {game.detail ? <Text style={styles.detail}>{game.detail}</Text> : null}
      </View>
      <TeamColumn side={game.home} game={game} />
    </View>
  );
}

const styles = StyleSheet.create({
  matchup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingTop: 20,
    paddingBottom: space.xs,
  },
  team: {
    flexDirection: 'column',
    alignItems: 'center',
    width: 56,
    gap: 6,
    paddingHorizontal: 0,
    borderBottomWidth: 0,
  },
  abbr: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textTertiary,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    gap: space.xs,
  },
  scores: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  dash: {
    width: 8,
    height: 2,
    borderRadius: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  status: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  detail: {
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '500',
    color: colors.textTertiary,
    fontVariant: ['tabular-nums'],
  },
});
