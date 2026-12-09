/**
 * RemoteImage — expo-image with a soft placeholder. Seeded restaurants and items have EMPTY image
 * URLs, so the placeholder (primarySoft box + Ionicon) shows whenever the url is empty or fails.
 *
 * | Prop               | Type                 | Default               | Notes |
 * |--------------------|----------------------|-----------------------|-------|
 * | uri                | string               | —                     | API path (/uploads/…) or absolute URL; wrapped with assetUrl(). |
 * | icon               | IconName             | 'restaurant-outline'  | Placeholder icon ('fast-food-outline' for dishes). |
 * | iconSize           | number               | 28                    | |
 * | dimmed             | boolean              | false                 | Washed-out look for closed restaurants. |
 * | contentFit         | 'cover' \| 'contain' | 'cover'               | |
 * | accessibilityLabel | string               | —                     | Leave empty for decorative images. |
 * | style              | StyleProp<ViewStyle> | —                     | Size, aspectRatio and radius of the box. |
 * | testID             | string               | —                     | The placeholder gets `${testID}-placeholder`. |
 */
import { useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { assetUrl } from '../../api/client';
import { colors } from '../../theme';
import type { IconName } from '../ui';

export interface RemoteImageProps {
  uri?: string;
  icon?: IconName;
  iconSize?: number;
  dimmed?: boolean;
  contentFit?: 'cover' | 'contain';
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function RemoteImage({
  uri,
  icon = 'restaurant-outline',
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
          onError={() => setFailedUrl(url ?? null)}
          accessible={false}
        />
      ) : (
        <View style={styles.placeholder} testID={testID ? `${testID}-placeholder` : undefined}>
          <Ionicons name={icon} size={iconSize} color={colors.primary} />
        </View>
      )}
      {dimmed ? <View style={styles.dim} pointerEvents="none" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden', backgroundColor: colors.primarySoft },
  placeholder: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  // A white wash reads as "greyed out" without a grayscale filter (not available on every platform).
  dim: { ...StyleSheet.absoluteFill, backgroundColor: colors.surface, opacity: 0.55 },
});
