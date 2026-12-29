import { Stack } from 'expo-router';
import { RefreshControl, SectionList, Text } from 'react-native';
import { useTeams } from '@/api/queries';
import type { TeamSummary, TeamsIndex } from '@/api/schemas';
import { Chevron } from '@/components/chevron';
import { leagueHeaderOptions } from '@/components/league-picker';
import { Notice } from '@/components/notice';
import { QueryFallback } from '@/components/query-fallback';
import { RefreshError } from '@/components/refresh-error';
import { RowLink } from '@/components/row-link';
import { Screen } from '@/components/screen';
import { TeamLogo } from '@/components/team-logo';
import type { League } from '@/domain/league';
import { teamHref } from '@/navigation/hrefs';
import { setPreferredLeague, usePreferredLeague } from '@/state/preferences';
import { colors, space, typography } from '@/theme';

type TeamSection = { readonly key: string; readonly title: string; readonly data: readonly TeamSummary[] };

// College leagues can send only the flat team list.
function teamSections(index: TeamsIndex): TeamSection[] {
  const groups = index.groups.filter((group) => group.teams.length > 0);
  if (!groups.length) return index.teams.length ? [{ key: 'all', title: 'All teams', data: index.teams }] : [];
  return groups.map((group) => ({
    key: group.id,
    title: [group.conference, group.name].filter(Boolean).join(' · '),
    data: group.teams,
  }));
}

function TeamRow({ league, team }: { league: League; team: TeamSummary }) {
  const name = team.fullName || team.name;
  return (
    <RowLink href={teamHref({ league, id: team.id })} accessibilityLabel={name} testID={`team-${team.id}`}>
      <TeamLogo uri={team.logo} abbr={team.abbr} size={28} />
      <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: colors.text }}>{name}</Text>
      <Chevron />
    </RowLink>
  );
}

export function TeamsScreen() {
  const league = usePreferredLeague();
  const teams = useTeams({ league });
  const { state } = teams;
  return (
    <Screen>
      <Stack.Screen
        options={{
          title: 'Teams',
          ...leagueHeaderOptions({ value: league, onChange: setPreferredLeague }),
        }}
      />
      <SectionList
        testID="teams-scroll"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingBottom: space.xl }}
        stickySectionHeadersEnabled={false}
        sections={state.kind === 'ready' ? teamSections(state.data) : []}
        keyExtractor={(team) => team.id}
        renderItem={({ item }) => <TeamRow league={league} team={item} />}
        renderSectionHeader={({ section }) => (
          <Text
            accessibilityRole="header"
            style={[typography.label, { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 6 }]}
          >
            {section.title}
          </Text>
        )}
        ListHeaderComponent={
          state.kind === 'ready' && state.refreshError ? (
            <RefreshError error={state.refreshError} onRetry={teams.retry} />
          ) : undefined
        }
        ListEmptyComponent={
          state.kind === 'ready' ? (
            <Notice title="No teams yet." />
          ) : (
            <QueryFallback state={state} subject="Teams" onRetry={teams.retry} />
          )
        }
        refreshControl={
          <RefreshControl refreshing={teams.refreshing} onRefresh={teams.refresh} tintColor={colors.textTertiary} />
        }
      />
    </Screen>
  );
}
