import { Image } from 'expo-image';
import React, { useEffect, useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { useApp } from '@/context/AppContext';
import { getHighResCoverUrl } from '@/services/api';

interface GameCoverProps {
  steamAppID?: string | null;
  thumb?: string;
  style?: StyleProp<ViewStyle>;
  borderRadius?: number;
}

export function GameCover({ steamAppID, thumb, style, borderRadius = 10 }: GameCoverProps) {
  const { colors } = useApp();
  const highRes = getHighResCoverUrl(steamAppID, thumb);
  const [uri, setUri] = useState(highRes || thumb || '');

  useEffect(() => {
    setUri(getHighResCoverUrl(steamAppID, thumb) || thumb || '');
  }, [steamAppID, thumb]);

  return (
    <View
      style={[
        styles.container,
        {
          borderRadius,
          backgroundColor: colors.surfaceElevated,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={[StyleSheet.absoluteFill, { borderRadius }]}
          contentFit="cover"
          transition={180}
          onError={() => {
            if (thumb && uri !== thumb) {
              setUri(thumb);
            }
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    borderWidth: 1,
  },
});
