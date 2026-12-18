/**
 * RemoteImage — expo-image with a soft placeholder. Seeded restaurants and items have EMPTY image
 * URLs, so the placeholder (PhotoPlaceholder) shows whenever the url is empty or fails.
 *
 * | Prop               | Type                 | Default               | Notes |
 * |--------------------|----------------------|-----------------------|-------|
 * | uri                | string               | —                     | API path (/uploads/…) or absolute URL; wrapped with assetUrl(). |
 * | label              | string               | —                     | Dish name or cuisines; picks the placeholder icon and tint. |
 * | iconSize           | number               | 28                    | |
 * | dimmed             | boolean              | false                 | Washed-out look for closed restaurants. |
 * | contentFit         | 'cover' \| 'contain' | 'cover'               | |
 * | accessibilityLabel | string               | —                     | Leave empty for decorative images. |
 * | style              | StyleProp<ViewStyle> | —                     | Size, aspectRatio and radius of the box. |
 * | testID             | string               | —                     | The placeholder gets `${testID}-placeholder`. |
 */
import { useState } from 'react';
import { Image } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { assetUrl } from '../../api/client';
import { colors } from '../../theme';
import { PhotoPlaceholder } from '../ui';

export interface RemoteImageProps {
  uri?: string;
  label?: string;
  iconSize?: number;
  dimmed?: boolean;
  contentFit?: 'cover' | 'contain';
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function RemoteImage({
  uri,
  label,
  iconSize = 28,
  dimmed = false,
  contentFit = 'cover',
  accessibilityLabel,
  style,
  testID,
}: RemoteImageProps) {
  const url = assetUrl(uri);
  // Remember which url failed, so a new url gets a fresh try.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(url) && failedUrl !== url;

  return (
    <View
      style={[styles.box, style]}
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    >
      {showImage ? (
        <Image
          source={{ uri: url }}
          style={StyleSheet.absoluteFill}
          contentFit={contentFit}
          transition={150}
          cachePolicy="memory-disk"
          onError={() => setFailedUrl(url ?? null)}
          accessible={false}
        />
      ) : (
        <PhotoPlaceholder
          label={label}
          iconSize={iconSize}
          testID={testID ? `${testID}-placeholder` : undefined}
        />
      )}
      {dimmed ? <View style={styles.dim} pointerEvents="none" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden', backgroundColor: colors.primarySoft },
  // A white wash reads as "greyed out" without a grayscale filter (not available on every platform).
  dim: { ...StyleSheet.absoluteFill, backgroundColor: colors.surface, opacity: 0.55 },
});
