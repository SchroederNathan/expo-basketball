import { useGlobalSearchParams, useIsFocused, usePathname, useRouter } from 'expo-router';
import { HeaderHeightContext } from 'expo-router/react-navigation';
import { SymbolView } from 'expo-symbols';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GameScreen } from '@/screens/game';
import { PlayerScreen } from '@/screens/player';
import { TeamScreen } from '@/screens/team';
import { usePreferredLeague } from '@/state/preferences';
import { colors, layout, space, typography } from '@/theme';
import { detailEntryFromPath, detailHref, detailKey, detailParams, type DetailEntry } from './hrefs';
import {
  DetailPaneContext,
  SPLIT_MIN_WIDTH,
  SplitLinksContext,
  createPaneHeaderStore,
  listPaneWidth,
  usePaneHeaderOptions,
  type PaneHeaderStore,
  type SplitLinks,
} from './split';

const PANE_HEADER_HEIGHT = 44;
const IOS_RESIZE_SETTLE_MS = 500;

// Wraps one tab's stack. Narrow windows render the stack alone, exactly as on
// a phone. Wide windows keep the stack (the list) in a left column and show
// the selected entry in a detail pane on the right. The stack stays mounted
// in the same place in the tree, so folding and unfolding keeps its state.
export function SplitView({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const split = width >= SPLIT_MIN_WIDTH;
  const [history, setHistory] = useState<readonly DetailEntry[]>([]);
  const focused = useIsFocused();
  const pathname = usePathname();
  const params = useGlobalSearchParams();
  const router = useRouter();
  const league = usePreferredLeague();
  const lastLeague = useRef(league);
  const initial = useRef(pathname === '/' && !params.date);

  useEffect(() => {
    if (!focused || pathname !== '/' || params.date) initial.current = false;
    // Entity IDs can repeat across leagues. Drop the previous pane selection
    // in each retained tab when its browse league changes.
    if (lastLeague.current !== league) {
      lastLeague.current = league;
      initial.current = false;
      setHistory([]);
    }
  }, [focused, pathname, params.date, league]);

  // Move the open detail between the stack and the pane when the width
  // crosses the breakpoint: a detail pushed while narrow (or by a deep link)
  // moves into the pane, and the pane's history pushes onto the stack when
  // the window narrows. Only the focused tab acts, because the router targets
  // the focused stack. The pathname updates after the dismiss settles, so the
  // ref keeps a rerun in between from dismissing a second time.
  const moved = useRef<string | null>(null);
  useEffect(() => {
    if (!focused) return;
    if (split) {
      const entry = detailEntryFromPath(pathname, params);
      if (entry === null) {
        moved.current = null;
      } else if (moved.current !== pathname && router.canDismiss()) {
        moved.current = pathname;
        router.dismissAll();
        setHistory([entry]);
      }
    }
  }, [split, focused, pathname, params, router]);

  useEffect(() => {
    if (split || !focused || history.length === 0) return;
    const restoreStack = () => {
      for (const entry of history) router.push(detailHref(entry));
      setHistory([]);
    };
    if (Platform.OS !== 'ios') return restoreStack();

    // When the Duo closes, UIKit is still laying out the vertical tab bar
    // after the new window size arrives. Pushing a screen during that layout
    // can mutate the controller list while UIKit iterates it.
    const timer = setTimeout(restoreStack, IOS_RESIZE_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [split, focused, history, router]);

  const top = history.at(-1);
  const listLinks = useMemo<SplitLinks>(
    () => ({
      open: (entry) => {
        initial.current = false;
        setHistory([entry]);
      },
      openInitial: (entry) => {
        if (!initial.current) return;
        initial.current = false;
        setHistory((current) => current.length ? current : [entry]);
      },
      selectedKey: top ? detailKey(top) : null,
    }),
    [top],
  );
  const paneLinks = useMemo<SplitLinks>(
    () => ({ open: (entry) => setHistory((current) => [...current, entry]), selectedKey: null }),
    [],
  );

  return (
    <View style={styles.row}>
      <View style={split ? { width: listPaneWidth(width) } : styles.fill}>
        <SplitLinksContext value={split ? listLinks : null}>{children}</SplitLinksContext>
      </View>
      {split || (Platform.OS === 'ios' && top) ? (
        <View style={split ? styles.detailPane : styles.collapsingPane}>
          <SplitLinksContext value={paneLinks}>
            {top ? (
              <PaneEntry
                key={detailKey(top)}
                entry={top}
                onBack={history.length > 1 ? () => setHistory((current) => current.slice(0, -1)) : null}
              />
            ) : (
              <EmptyPane />
            )}
          </SplitLinksContext>
        </View>
      ) : null}
    </View>
  );
}

function PaneEntry({ entry, onBack }: { entry: DetailEntry; onBack: (() => void) | null }) {
  const [header] = useState(createPaneHeaderStore);
  const insets = useSafeAreaInsets();
  const pane = useMemo(() => ({ params: detailParams(entry), header }), [entry, header]);
  return (
    <>
      <HeaderHeightContext value={insets.top + PANE_HEADER_HEIGHT}>
        <DetailPaneContext value={pane}>
          <DetailScreen entry={entry} />
        </DetailPaneContext>
      </HeaderHeightContext>
      <PaneHeader store={header} onBack={onBack} />
    </>
  );
}

function DetailScreen({ entry }: { entry: DetailEntry }) {
  switch (entry.kind) {
    case 'game':
      return <GameScreen />;
    case 'team':
      return <TeamScreen />;
    case 'player':
      return <PlayerScreen />;
  }
}

function PaneHeader({ store, onBack }: { store: PaneHeaderStore; onBack: (() => void) | null }) {
  const insets = useSafeAreaInsets();
  const { headerRight } = usePaneHeaderOptions(store);
  if (!onBack && !headerRight) return null;
  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.header,
        { paddingTop: insets.top, paddingRight: space.sm + insets.right, height: insets.top + PANE_HEADER_HEIGHT },
      ]}
    >
      <View pointerEvents="box-none">
        {onBack ? (
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={6}
            style={({ pressed }) => [styles.back, { opacity: pressed ? 0.5 : 1 }]}
          >
            <SymbolView
              name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
              size={20}
              weight="semibold"
              tintColor={colors.text}
            />
          </Pressable>
        ) : null}
      </View>
      <View pointerEvents="box-none">
        {headerRight?.({ tintColor: colors.text, canGoBack: onBack !== null })}
      </View>
    </View>
  );
}

function EmptyPane() {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.empty, { paddingTop: insets.top }]}>
      <SymbolView name={{ ios: 'basketball', android: 'sports_basketball', web: 'sports_basketball' }}
        size={40} tintColor={colors.textTertiary} />
      <Text style={{ fontSize: 20, fontWeight: '700', textAlign: 'center', color: colors.text }}>
        Choose a game, team, or player
      </Text>
      <Text style={[typography.subhead, { color: colors.textTertiary, textAlign: 'center' }]}>
        Details appear here while you keep browsing.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.background,
  },
  fill: {
    flex: 1,
  },
  detailPane: {
    flex: 1,
    backgroundColor: colors.background,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: colors.hairline,
  },
  collapsingPane: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.background,
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.sm,
  },
  back: {
    width: layout.minTouch,
    height: layout.minTouch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    flex: 1,
    gap: 10,
    paddingHorizontal: space.xxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
