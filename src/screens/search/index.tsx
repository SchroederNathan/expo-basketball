import { Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Platform, RefreshControl, Text, TextInput, View } from 'react-native';
import type { SearchBarCommands } from 'react-native-screens';
import { useSearch } from '@/api/queries';
import type { SearchHit } from '@/api/schemas';
import { Chevron } from '@/components/chevron';
import { Headshot } from '@/components/headshot';
import { leagueHeaderOptions } from '@/components/league-picker';
import { Notice } from '@/components/notice';
import { QueryFallback } from '@/components/query-fallback';
import { RefreshError } from '@/components/refresh-error';
import { RowLink } from '@/components/row-link';
import { Screen } from '@/components/screen';
import { TeamLogo } from '@/components/team-logo';
import type { League } from '@/domain/league';
import { MIN_SEARCH_LENGTH, toSearchQuery } from '@/domain/search';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { playerHref, teamHref } from '@/navigation/hrefs';
import { useSplitLinks } from '@/navigation/split';
import { setPreferredLeague, usePreferredLeague } from '@/state/preferences';
import { colors, layout, radius, space, typography } from '@/theme';

function HitRow({ league, hit }: { league: League; hit: SearchHit }) {
  const href = hit.type === 'team' ? teamHref({ league, id: hit.id }) : playerHref({ league, id: hit.id });
  return (
    <RowLink
      href={href}
      accessibilityLabel={[hit.name, hit.type === 'team' ? 'team' : hit.subtitle].filter(Boolean).join(', ')}
      testID={`hit-${hit.type}-${hit.id}`}
      style={{ minHeight: 60 }}
    >
      {hit.type === 'team' ? (
        <TeamLogo uri={hit.image} abbr={hit.name.slice(0, 3).toUpperCase()} size={40} />
      ) : (
        <Headshot uri={hit.image} name={hit.name} size={40} />
      )}
      <View style={{ flex: 1, gap: space.xxs }}>
        <Text style={{ fontSize: 15, fontWeight: '600', color: colors.text }}>{hit.name}</Text>
        {hit.subtitle ? <Text style={{ fontSize: 12, color: colors.textTertiary }}>{hit.subtitle}</Text> : null}
      </View>
      <Chevron />
    </RowLink>
  );
}

export function SearchScreen() {
  const league = usePreferredLeague();
  const [text, setText] = useState('');
  const typed = toSearchQuery(text);
  const settled = useDebouncedValue(typed, 200);
  const query = typed === settled ? typed : null;
  const search = useSearch({ league, query });
  const { state } = search;

  // Opening a result in the adjacent pane keeps this screen focused.
  const searchBar = useRef<SearchBarCommands>(null);
  const selectedKey = useSplitLinks()?.selectedKey;
  useEffect(() => {
    if (selectedKey) searchBar.current?.blur();
  }, [selectedKey]);

  let empty;
  if (!text.trim()) {
    empty = <Notice title="Find a team or a player by name." />;
  } else if (typed === null) {
    const tooShort = text.trim().length < MIN_SEARCH_LENGTH;
    empty = <Notice title={tooShort ? 'Type at least two characters.' : 'Try a shorter name.'} />;
  } else if (query === null) {
    empty = <QueryFallback state={{ kind: 'loading' }} subject="Results" onRetry={search.retry} />;
  } else if (state.kind === 'ready') {
    empty = <Notice title={`Nothing matches “${query}”.`} />;
  } else {
    empty = <QueryFallback state={state} subject="Results" onRetry={search.retry} />;
  }

  const results = query !== null && state.kind === 'ready' ? state.data.results : [];
  return (
    <Screen>
      <Stack.Screen
        options={{
          title: 'Search',
          ...leagueHeaderOptions({ value: league, onChange: setPreferredLeague }),
          headerSearchBarOptions: {
            ref: searchBar,
            placeholder: 'Teams and players',
            autoCapitalize: 'none',
            hideWhenScrolling: false,
            hideNavigationBar: false,
            obscureBackground: false,
            onChangeText: (event) => setText(event.nativeEvent.text),
            onCancelButtonPress: () => setText(''),
            onClose: () => setText(''),
          },
        }}
      />
      <FlatList
        testID="search-scroll"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingBottom: space.xl }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        data={results}
        keyExtractor={(hit) => `${hit.type}-${hit.id}`}
        renderItem={({ item }) => <HitRow league={league} hit={item} />}
        ListHeaderComponent={
          <>
            {Platform.OS === 'web' ? (
              <TextInput
                testID="search-input"
                accessibilityLabel="Search teams and players"
                placeholder="Teams and players"
                placeholderTextColor={colors.textTertiary}
                value={text}
                onChangeText={setText}
                autoCapitalize="none"
                style={{
                  ...typography.body,
                  marginHorizontal: layout.screenPadding,
                  marginVertical: space.sm,
                  paddingHorizontal: space.md,
                  minHeight: layout.minTouch,
                  backgroundColor: colors.fill,
                  borderRadius: radius.full,
                }}
              />
            ) : null}
            {results.length > 0 && state.kind === 'ready' && state.refreshError ? (
              <RefreshError error={state.refreshError} onRetry={search.retry} />
            ) : null}
          </>
        }
        ListEmptyComponent={empty}
        refreshControl={
          query !== null ? (
            <RefreshControl refreshing={search.refreshing} onRefresh={search.refresh} tintColor={colors.textTertiary} />
          ) : undefined
        }
      />
    </Screen>
  );
}
