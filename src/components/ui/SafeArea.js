import React, { useContext } from 'react';
import { SafeAreaView as NativeSafeAreaView } from 'react-native-safe-area-context';
import { HeaderShownContext } from '@react-navigation/elements';

// Native navigation headers already consume the top inset. Full-screen auth views do not.
/** @param {any} props */
export function SafeAreaView({ edges, ...props }) {
  const headerShown = useContext(HeaderShownContext);
  return <NativeSafeAreaView edges={edges || (headerShown ? ['left', 'right', 'bottom'] : ['top', 'left', 'right', 'bottom'])} {...props} />;
}
