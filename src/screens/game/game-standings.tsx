import { Text, View } from 'react-native';
import type { StandingGroup } from '@/api/schemas';
import { Notice } from '@/components/notice';
import { StandingsTable } from '@/components/standings-table';
import type { League } from '@/domain/league';
import { layout, space, typography } from '@/theme';
import { GameFilter, GameFilters } from './game-filters';

type GameStandingsProps = {
  league: League;
  season: string;
  groups: readonly StandingGroup[];
  selected: string | null;
  onSelect: (id: string) => void;
};

export function GameStandings({ league, season, groups, selected, onSelect }: GameStandingsProps) {
  const group = groups.find((item) => item.id === selected) ?? groups[0];
  if (!group) {
    return (
      <View testID="game-standings-empty" style={{ paddingHorizontal: layout.screenPadding }}>
        <Notice title="Standings aren’t available." />
      </View>
    );
  }
  return (
    <View style={{ gap: space.lg }}>
      <View style={{ paddingHorizontal: layout.screenPadding }}>
        <GameFilters>
          {groups.map((item) => (
            <GameFilter
              key={item.id}
              label={item.name || item.fullName}
              selected={group.id === item.id}
              onPress={() => onSelect(item.id)}
              testID={`group-${item.id}`}
            />
          ))}
          {season ? <Text style={[typography.caption, { paddingHorizontal: space.xs }]}>{season}</Text> : null}
        </GameFilters>
      </View>
      <StandingsTable league={league} sections={[{ key: group.id, title: '', rows: group.rows }]} />
    </View>
  );
}
