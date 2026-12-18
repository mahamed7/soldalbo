/**
 * RemoteImage — API image with a placeholder. Seeded images are empty strings and uploads are
 * relative paths, so this always runs the URL through assetUrl() and falls back to an icon
 * when there is no image or it fails to load.
 *
 * | Prop    | Type                 | Default               | Notes |
 * |---------|----------------------|-----------------------|-------|
 * | uri     | string               | —                     | Relative (/uploads/…) or absolute URL; '' shows the placeholder. |
 * | size    | number               | —                     | Square size. Or use `style` with aspectRatio for wide images. |
 * | icon    | IconName             | 'fast-food-outline'   | Placeholder icon. |
 * | rounded | number               | radius.sm             | Corner radius. |
 * | style   | StyleProp<ViewStyle> | —                     | |
 * | accessibilityLabel | string    | —                     | Omit for decorative images. |
 */
import { useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { assetUrl } from '../../api/client';
import { colors, radius } from '../../theme';
import { PhotoPlaceholder, type IconName } from '../ui';

export interface RemoteImageProps {
  uri?: string;
  size?: number;
  icon?: IconName;
  label?: string;
  rounded?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  testID?: string;
}

export function RemoteImage({
  uri,
  size,
  icon = 'fast-food-outline',
  label,
  rounded = radius.sm,
  style,
  accessibilityLabel,
  testID,
}: RemoteImageProps) {
  const [failed, setFailed] = useState(false);
  const [prevUri, setPrevUri] = useState(uri);
  if (prevUri !== uri) {
    setPrevUri(uri);
    setFailed(false);
  }
  const src = assetUrl(uri);
  const box: StyleProp<ViewStyle> = [
    styles.box,
    { borderRadius: rounded },
    size ? { width: size, height: size } : null,
    style,
  ];

  if (!src || failed) {
    return (
      <View
        style={[box, styles.placeholder]}
        testID={testID}
        accessible={Boolean(accessibilityLabel)}
        accessibilityLabel={accessibilityLabel ? `${accessibilityLabel} (no image)` : undefined}
      >
        {label !== undefined ? (
          <PhotoPlaceholder label={label} iconSize={Math.min(32, Math.round((size ?? 64) * 0.4))} />
        ) : (
          <Ionicons name={icon} size={Math.min(32, Math.round((size ?? 64) * 0.4))} color={colors.primary} />
        )}
      </View>
    );
  }

  return (
    <View style={box} testID={testID}>
      <Image
        source={{ uri: src }}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        transition={150}
        cachePolicy="memory-disk"
        onError={() => setFailed(true)}
        accessible={Boolean(accessibilityLabel)}
        accessibilityLabel={accessibilityLabel}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden', backgroundColor: colors.primarySoft },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
});
