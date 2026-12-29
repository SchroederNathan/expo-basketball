import { requireNativeView, requireOptionalNativeModule } from 'expo';
import { Platform, StyleSheet, type LayoutRectangle, type ViewProps } from 'react-native';

export type WindowRegions = {
  width: number;
  height: number;
  division?: LayoutRectangle;
};

type Props = ViewProps & {
  onRegionsChange: (event: { nativeEvent: WindowRegions }) => void;
};

// Older development clients and updates on earlier binaries still use window dimensions.
const NativeView = Platform.OS === 'ios' && requireOptionalNativeModule('WindowRegions')
  ? requireNativeView<Props>('WindowRegions')
  : null;

export function WindowRegionsView({ onChange }: { onChange: (regions: WindowRegions) => void }) {
  if (!NativeView) return null;
  return (
    <NativeView
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onRegionsChange={({ nativeEvent }) => onChange(nativeEvent)}
    />
  );
}
