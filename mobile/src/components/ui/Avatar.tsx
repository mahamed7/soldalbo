/**
 * Avatar — round image, or initials when there is no image or it fails to load.
 *
 * | Prop     | Type                     | Default | Notes |
 * |----------|--------------------------|---------|-------|
 * | name     | string                   | —       | Used for initials ("Amina Yusuf" → "AY") and the accessibility label. |
 * | imageUrl | string                   | —       | Absolute URL; wrap API paths with `assetUrl()` from src/api/client. |
 * | size     | number                   | 40      | Diameter in dp. |
 * | tone     | 'soft' \| 'primary' \| 'neutral' | 'soft' | Initials colours: soft = primarySoft/primaryText, primary = orange/white, neutral = border/charcoal. |
 * | style    | StyleProp<ViewStyle>     | —       | |
 */
import { useState } from 'react';
import { Image } from 'expo-image';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fonts } from '../../theme';

export interface AvatarProps {
  name?: string;
  imageUrl?: string;
  size?: number;
  tone?: 'soft' | 'primary' | 'neutral';
  style?: StyleProp<ViewStyle>;
}

export function initialsOf(name?: string): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const first = words[0][0] ?? '';
  const last = words.length > 1 ? (words[words.length - 1][0] ?? '') : '';
  return (first + last).toUpperCase();
}

const TONES = {
  soft: { bg: colors.primarySoft, fg: colors.primaryText },
  primary: { bg: colors.primary, fg: colors.white },
  neutral: { bg: colors.border, fg: colors.charcoal },
} as const;

export function Avatar({ name, imageUrl, size = 40, tone = 'soft', style }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const t = TONES[tone];
  const shape = { width: size, height: size, borderRadius: size / 2 };

  return (
    <View
      style={[styles.base, shape, { backgroundColor: t.bg }, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={name ?? 'Avatar'}
    >
      {imageUrl && !failed ? (
        <Image
          source={{ uri: imageUrl }}
          style={shape}
          contentFit="cover"
          transition={150}
          cachePolicy="memory-disk"
          onError={() => setFailed(true)}
        />
      ) : (
        <Text
          style={{ fontFamily: fonts.semibold, fontSize: Math.round(size * 0.36), color: t.fg }}
          maxFontSizeMultiplier={1}
        >
          {initialsOf(name)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
