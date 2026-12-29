import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { FlowChart as FlowChartData } from '@/api/schemas';
import { colors, space } from '@/theme';

type FlowChartProps = {
  flow: FlowChartData;
  awayLabel: string;
  homeLabel: string;
  compact?: boolean;
};

// The service plots away leads above the midpoint and home leads below it.
// Stretch the paths to the pane, keeping the live dot round at any width.
export function FlowChart({ flow, awayLabel, homeLabel, compact }: FlowChartProps) {
  if (flow.empty || !flow.line) return null;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Game flow. ${awayLabel} leads plot above the line, ${homeLabel} leads below it.`}
      testID="game-flow"
      style={[styles.container, compact && { marginTop: space.sm }]}
    >
      <Svg width="100%" height={compact ? 40 : 64} viewBox={`0 0 ${flow.width} ${flow.height}`} preserveAspectRatio="none">
        <Path d={flow.grid} stroke="rgba(255, 255, 255, 0.07)" fill="none" vectorEffect="non-scaling-stroke" />
        <Path
          d={`M0 ${flow.height / 2} H${flow.width}`}
          stroke="rgba(255, 255, 255, 0.18)"
          strokeDasharray="2 4"
          vectorEffect="non-scaling-stroke"
        />
        <Path d={flow.awayArea} fill={flow.awayColor} fillOpacity={0.55} />
        <Path d={flow.homeArea} fill={flow.homeColor} fillOpacity={0.55} />
        <Path
          d={flow.line}
          stroke={colors.foreground}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          vectorEffect="non-scaling-stroke"
        />
      </Svg>
      {flow.showDot ? (
        <View
          style={[
            styles.halo,
            { left: `${100 * flow.dotX / flow.width}%`, top: `${100 * flow.dotY / flow.height}%` },
          ]}
        >
          <View style={styles.dot} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: space.xl,
    marginTop: 20,
  },
  halo: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    width: 12,
    height: 12,
    marginLeft: -6,
    marginTop: -6,
    borderRadius: 6,
    backgroundColor: `${colors.live}40`,
  },
  dot: {
    width: 6.4,
    height: 6.4,
    borderRadius: 3.2,
    backgroundColor: colors.live,
  },
});
