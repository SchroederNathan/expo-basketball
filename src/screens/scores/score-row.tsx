import { StyleSheet, Text, View } from 'react-native';
import type { Game, GameSide } from '@/api/schemas';
import { RowLink } from '@/components/row-link';
import { TeamLogo } from '@/components/team-logo';
import { gameHref } from '@/navigation/hrefs';
import { colors, space } from '@/theme';

function sideLabel(side: GameSide): string {
  return side.rank ? `${side.rank} ${side.name}` : side.name;
}

function accessibilityLabel(game: Game): string {
  const status = [game.status, game.detail].filter((part) => part.length > 0).join(', ');
  if (game.state === 'pre') return `${sideLabel(game.away)} at ${sideLabel(game.home)}, ${status}`;
  const live = game.state === 'in' ? 'Live, ' : '';
  return `${live}${sideLabel(game.away)} ${game.away.score}, ${sideLabel(game.home)} ${game.home.score}, ${status}`;
}

function TeamColumn({ side, scheduled }: { side: GameSide; scheduled: boolean }) {
  return (
    <View style={styles.team}>
      <TeamLogo uri={side.logo} abbr={side.abbr} size={32} />
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[styles.abbr, { color: scheduled || side.leading ? colors.text : colors.textSecondary }]}
      >
        {side.abbr}
      </Text>
      <Text numberOfLines={1} adjustsFontSizeToFit style={styles.detail}>{side.record}</Text>
    </View>
  );
}

function Score({ side }: { side: GameSide }) {
  return (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.78}
      style={[styles.score, side.leading ? styles.leading : styles.trailing]}
    >
      {side.score}
    </Text>
  );
}

function GameStatus({ game }: { game: Game }) {
  if (game.state === 'pre') {
    return (
      <>
        <Text numberOfLines={1} adjustsFontSizeToFit style={styles.time}>{game.status}</Text>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78} style={styles.detail}>
          {game.detail}
        </Text>
      </>
    );
  }
  return (
    <>
      <View style={styles.scores}>
        <Score side={game.away} />
        <View style={styles.dash} />
        <Score side={game.home} />
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78} style={styles.detail}>
        <Text style={{ color: game.state === 'in' ? colors.live : colors.text, fontWeight: '600' }}>
          {game.status}
        </Text>
        {game.detail ? ` · ${game.detail}` : ''}
      </Text>
    </>
  );
}

export function ScoreRow({ game }: { game: Game }) {
  return (
    <RowLink
      href={gameHref({ league: game.league, id: game.id })}
      testID={`game-${game.id}`}
      accessibilityLabel={accessibilityLabel(game)}
      style={styles.row}
    >
      <TeamColumn side={game.away} scheduled={game.state === 'pre'} />
      <View style={styles.center}>
        <GameStatus game={game} />
      </View>
      <TeamColumn side={game.home} scheduled={game.state === 'pre'} />
    </RowLink>
  );
}

const styles = StyleSheet.create({
  row: { gap: 0, paddingHorizontal: 0, paddingVertical: 18, borderBottomWidth: 0 },
  team: { width: 76, alignItems: 'center', gap: 6 },
  abbr: { fontSize: 13, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', gap: 6 },
  time: { fontSize: 24, fontWeight: '600', fontVariant: ['tabular-nums'], color: colors.text },
  detail: { fontSize: 12, fontVariant: ['tabular-nums'], color: colors.textTertiary },
  scores: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  score: { flexShrink: 1, fontSize: 30, fontVariant: ['tabular-nums'] },
  leading: { fontWeight: '600', color: colors.text },
  trailing: { fontWeight: '500', color: colors.textTertiary },
  dash: { width: 10, height: 2, borderRadius: 1, backgroundColor: 'rgba(255, 255, 255, 0.18)' },
});
