import { use, type PropsWithChildren } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DetailPaneContext, NativePaneLayoutContext, useSplitLinks } from '@/navigation/split';
import { colors } from '@/theme';

// Rows reach both edges of the window. Columns only touch one. Native
// headers and scroll views handle the vertical insets.
export function Screen({ children }: PropsWithChildren) {
  const split = useSplitLinks();
  const rows = use(NativePaneLayoutContext)?.kind === 'rows';
  const detail = use(DetailPaneContext);
  return (
    <SafeAreaView
      edges={split && !rows ? [detail ? 'right' : 'left'] : ['left', 'right']}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      {children}
    </SafeAreaView>
  );
}
