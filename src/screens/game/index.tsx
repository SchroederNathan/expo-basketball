import SegmentedControl from '@expo/ui/community/segmented-control';
import { useIsFocused } from 'expo-router';
import { use, useState } from 'react';
import { Platform, RefreshControl, Share, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { usePlays, useGame, useSeedGame } from '@/api/queries';
import type { Game, Play } from '@/api/schemas';
import { HeaderIconButton } from '@/components/header-icon-button';
import { Screen } from '@/components/screen';
import { InfoRows } from '@/components/info-rows';
import { InvalidLink } from '@/components/invalid-link';
import { Notice } from '@/components/notice';
import { QueryFallback } from '@/components/query-fallback';
import { RefreshError } from '@/components/refresh-error';
import { gameTitle, gameWebUrl } from '@/domain/game';
import type { GameRef } from '@/domain/ids';
import { playsInPeriod, resolvePeriod, type PeriodChoice } from '@/domain/plays';
import { useDetailInsets } from '@/navigation/detail-insets';
import { parseGameParams } from '@/navigation/hrefs';
import { DetailOptions, NativePaneLayoutContext, useDetailParams } from '@/navigation/split';
import { useCalendar } from '@/state/calendar';
import { colors, layout, space, typography } from '@/theme';
import { BoxHeader, BoxRow, boxRows, type BoxItem } from './box-score';
import { GameCurtain } from './curtain';
import { FlowChart } from './flow-chart';
import { GameStandings } from './game-standings';
import { GameHero } from './hero';
import { Linescore } from './linescore';
import { PeriodChips, PlayRow } from './plays';

type Section = 'box' | 'plays' | 'standings';

const SECTIONS: readonly { readonly key: Section; readonly label: string }[] = [
  { key: 'box', label: 'Box Score' },
  { key: 'plays', label: 'Plays' },
  { key: 'standings', label: 'Standings' },
];

type ListItem =
  | BoxItem
  | { readonly kind: 'standings'; readonly key: string }
  | { readonly kind: 'play'; readonly key: string; readonly play: Play };

async function shareGame(game: Game): Promise<void> {
  const title = gameTitle(game);
  const url = gameWebUrl(game);
  try {
    await Share.share(Platform.OS === 'ios' ? { url } : { title, message: `${title}\n${url}` });
  } catch {
    // The share sheet is unavailable here, for example in a browser without it.
  }
}

export function GameScreen() {
  const ref = parseGameParams(useDetailParams());
  if (ref === null) return <InvalidLink subject="game" />;
  return <GameDetail key={`${ref.league}:${ref.id}`} gameRef={ref} />;
}

function GameDetail({ gameRef }: { gameRef: GameRef }) {
  const { zone } = useCalendar();
  const { split, insetTop, paddingTop, paddingBottom, contentInsetAdjustmentBehavior } = useDetailInsets();
  const stacked = use(NativePaneLayoutContext)?.kind === 'rows';
  const nativeShareButton = Platform.OS === 'ios' && !split;
  const focused = useIsFocused();
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y + insetTop);
  });
  const seed = useSeedGame(gameRef);
  const detail = useGame({ ref: gameRef, zone });
  const [section, setSection] = useState<Section>('box');
  const [periodChoice, setPeriodChoice] = useState<PeriodChoice>({ kind: 'latest' });
  const [boxSide, setBoxSide] = useState(0);
  const [standingsGroup, setStandingsGroup] = useState<string | null>(null);

  const data = detail.state.kind === 'ready' ? detail.state.data : null;
  const game = data?.game ?? seed;
  const boxTeam = data?.box[boxSide] ?? data?.box[0];
  const plays = usePlays({
    ref: gameRef,
    enabled: section === 'plays' && data !== null,
    pollSeconds: data?.pollSeconds ?? 0,
    live: data?.game.state === 'in',
  });

  const feed = plays.state.kind === 'ready' ? plays.state.data : null;
  const chips = feed?.periods ?? [];
  const period = resolvePeriod(chips, periodChoice);

  let items: ListItem[] = [];
  if (data !== null) {
    if (section === 'box') items = boxRows(boxTeam);
    if (section === 'standings') items = [{ kind: 'standings', key: 'standings' }];
    if (section === 'plays' && feed !== null) {
      items = playsInPeriod(feed.plays, period).map((play) => ({ kind: 'play', key: play.id, play }));
    }
  }

  return (
    <Screen>
      <DetailOptions
        options={{
          title: '',
          headerTransparent: true,
          unstable_headerRightItems: game && nativeShareButton
            ? () => [{
                type: 'button',
                identifier: 'game-share',
                label: '',
                accessibilityLabel: 'Share',
                icon: { type: 'sfSymbol', name: 'square.and.arrow.up' },
                onPress: () => void shareGame(game),
              }]
            : undefined,
          headerRight: game && !nativeShareButton
            ? () => (
                <HeaderIconButton
                  icon={{ ios: 'square.and.arrow.up', android: 'share' }}
                  label="Share"
                  testID="game-share"
                  onPress={() => void shareGame(game)}
                />
              )
            : undefined,
        }}
      />
      <GameCurtain
        palette={game ? { kind: 'matchup', away: game.away.accent, home: game.home.accent } : null}
        active={focused}
        scrollY={scrollY}
      />
      <Animated.FlatList
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={styles.list}
        testID="game-scroll"
        contentInsetAdjustmentBehavior={contentInsetAdjustmentBehavior}
        contentContainerStyle={{ paddingTop, paddingBottom: space.xl + paddingBottom }}
        data={items}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => {
          switch (item.kind) {
            case 'heading':
            case 'player':
            case 'totals':
              return <BoxRow league={gameRef.league} item={item} />;
            case 'standings':
              return data ? (
                <GameStandings
                  league={gameRef.league}
                  season={data.standings.season}
                  groups={data.standings.groups}
                  selected={standingsGroup}
                  onSelect={setStandingsGroup}
                />
              ) : null;
            case 'play':
              return <PlayRow play={item.play} />;
            default: {
              const exhaustive: never = item;
              return exhaustive;
            }
          }
        }}
        ListHeaderComponent={
          <View>
            {game ? (
              <>
                <GameHero game={game} />
                {data ? (
                  <FlowChart flow={data.flow} awayLabel={game.away.abbr} homeLabel={game.home.abbr} compact={stacked} />
                ) : null}
                {data ? <Linescore linescore={data.linescore} away={game.away} home={game.home} /> : null}
              </>
            ) : null}
            {detail.state.kind === 'ready' ? (
              <>
                {detail.state.refreshError ? (
                  <RefreshError error={detail.state.refreshError} onRetry={detail.retry} />
                ) : null}
                <SegmentedControl
                  values={SECTIONS.map((entry) => entry.label)}
                  selectedIndex={SECTIONS.findIndex((entry) => entry.key === section)}
                  onChange={(event) => {
                    const next = SECTIONS[event.nativeEvent.selectedSegmentIndex];
                    if (next) setSection(next.key);
                  }}
                  accessibilityLabel="Game sections"
                  testID="segments"
                  style={[styles.sections, stacked && { marginTop: space.md }]}
                />
                {section === 'box' ? (
                  <BoxHeader detail={detail.state.data} team={boxTeam} onSelect={setBoxSide} />
                ) : null}
                {section === 'plays' && plays.state.kind === 'ready' && plays.state.refreshError ? (
                  <RefreshError error={plays.state.refreshError} onRetry={plays.retry} />
                ) : null}
                {section === 'plays' && chips.length > 0 ? (
                  <PeriodChips
                    chips={chips}
                    selected={period}
                    onSelect={(next) =>
                      setPeriodChoice(next === null ? { kind: 'all' } : { kind: 'period', period: next })
                    }
                  />
                ) : null}
              </>
            ) : (
              <QueryFallback state={detail.state} subject="This game" onRetry={detail.retry} />
            )}
          </View>
        }
        ListEmptyComponent={
          section === 'plays' && data !== null ? (
            plays.state.kind === 'ready' ? (
              <View testID="plays-empty" style={{ paddingHorizontal: layout.screenPadding }}>
                <Notice title="No plays yet." />
              </View>
            ) : (
              <QueryFallback state={plays.state} subject="Plays" onRetry={plays.retry} />
            )
          ) : undefined
        }
        ListFooterComponent={
          section === 'box' && data && data.info.length > 0 ? (
            <View style={styles.footer}>
              <Text accessibilityRole="header" style={[typography.label, { paddingBottom: space.sm }]}>Game info</Text>
              <InfoRows lines={data.info} />
            </View>
          ) : undefined
        }
        refreshControl={
          <RefreshControl
            refreshing={detail.refreshing || plays.refreshing}
            onRefresh={() => {
              detail.refresh();
              if (section === 'plays') plays.refresh();
            }}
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
    backgroundColor: 'transparent',
  },
  sections: {
    marginHorizontal: layout.screenPadding,
    marginVertical: space.xl,
  },
  footer: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: space.xl,
  },
});
