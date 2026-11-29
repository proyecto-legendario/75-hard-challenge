import { Image } from 'expo-image';
import { View } from 'react-native';

import { useTheme } from '@/theme';

/** Local photo with a themed placeholder; size is a token multiple. */
export function Thumbnail({
  uri,
  size,
  aspect = 1,
  accessibilityLabel,
  rounded = true,
}: {
  uri: string | null;
  size?: number;
  aspect?: number;
  accessibilityLabel?: string;
  rounded?: boolean;
}) {
  const theme = useTheme();
  const width = size ?? theme.sizes.thumb;
  const style = {
    width: size === undefined && aspect !== 1 ? '100%' : width,
    aspectRatio: aspect,
    borderRadius: rounded ? theme.radii.md : 0,
    backgroundColor: theme.colors.surfaceRaised,
    overflow: 'hidden',
  } as const;
  if (!uri) return <View style={style} />;
  return (
    <Image
      source={{ uri }}
      style={style}
      contentFit="cover"
      transition={theme.motion.fast}
      accessible={Boolean(accessibilityLabel)}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="image"
    />
  );
}
