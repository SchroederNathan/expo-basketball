import { useGlobalSearchParams, useIsFocused, useNavigationContainerRef, usePathname, useRouter } from 'expo-router';
import { HeaderHeightContext } from 'expo-router/react-navigation';
import { SymbolView } from 'expo-symbols';
import { use, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GameScreen } from '@/screens/game';
import { PlayerScreen } from '@/screens/player';
import { TeamScreen } from '@/screens/team';
import { usePreferredLeague } from '@/state/preferences';
import { colors, layout, space, typography } from '@/theme';
import { detailEntryFromPath, detailHistory, detailHref, detailKey, detailParams, type DetailEntry } from './hrefs';
import { paneLayout } from './pane-layout';
import {
  DetailPaneContext,
  SplitLinksContext,
  NativePaneLayoutContext,
  createPaneHeaderStore,
  usePaneHeaderOptions,
  type PaneHeaderStore,
  type SplitLinks,
} from './split';

const PANE_HEADER_HEIGHT = 44;
const IOS_RESIZE_SETTLE_MS = 500;

// The list stack stays mounted as its detail moves beside or below it.
export function SplitView({ children }: { children: ReactNode }) {
  const window = useWindowDimensions();
  const measured = use(NativePaneLayoutContext);
  const panes = measured ?? paneLayout(window);
  const split = panes.kind !== 'single';
  const [history, setHistory] = useState<readonly DetailEntry[]>([]);
  const focused = useIsFocused();
  const pathname = usePathname();
  const params = useGlobalSearchParams();
  const router = useRouter();
  const navigation = useNavigationContainerRef();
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
        const entries = detailHistory(navigation.current?.getRootState(), entry);
        router.dismissAll();
        setHistory(entries);
      }
    }
  }, [split, focused, pathname, params, router, navigation]);

  useEffect(() => {
    if (split || !focused || history.length === 0) return;
    const restoreStack = () => {
      for (const entry of history) router.push(detailHref(entry));
      setHistory([]);
    };
    if (Platform.OS !== 'ios' || measured) return restoreStack();

    // Earlier clients report the new dimensions before UIKit finishes
    // updating the tab bar. Keep the pane in place through that transition.
    const timer = setTimeout(restoreStack, IOS_RESIZE_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [split, focused, history, router, measured]);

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

  const rows = panes.kind === 'rows';
  const listStyle = !split ? styles.fill : rows
    ? { height: panes.size, marginBottom: panes.gap }
    : { width: panes.size, marginRight: panes.gap };
  const detailStyle = !split ? styles.collapsingPane : rows ? styles.fill : styles.detailPane;
  return (
    <View style={[styles.row, rows && { flexDirection: 'column' }]}>
      <View style={listStyle}>
        <SplitLinksContext value={split ? listLinks : null}>{children}</SplitLinksContext>
      </View>
      {split || (Platform.OS === 'ios' && top) ? (
        <View style={detailStyle}>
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

// A lower pane starts below the crease. Only side-by-side panes reach the top edge.
function usePaneInsets() {
  const insets = useSafeAreaInsets();
  const rows = use(NativePaneLayoutContext)?.kind === 'rows';
  return { top: rows ? 0 : insets.top, left: rows ? insets.left : 0, right: insets.right };
}

function PaneEntry({ entry, onBack }: { entry: DetailEntry; onBack: (() => void) | null }) {
  const [header] = useState(createPaneHeaderStore);
  const insets = usePaneInsets();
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
  const insets = usePaneInsets();
  const { headerRight } = usePaneHeaderOptions(store);
  if (!onBack && !headerRight) return null;
  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.header,
        {
          paddingTop: insets.top,
          paddingLeft: space.sm + insets.left,
          paddingRight: space.sm + insets.right,
          height: insets.top + PANE_HEADER_HEIGHT,
        },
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
  const insets = usePaneInsets();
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
