/**
 * ImagePickerField — tap to choose a photo from the gallery (expo-image-picker, cropped to
 * `aspect`), uploads it at once (POST /admin/uploads) and reports the relative URL.
 * Shows the current image or a placeholder, upload progress, and errors.
 *
 * | Prop     | Type                   | Default   | Notes |
 * |----------|------------------------|-----------|-------|
 * | label    | string                 | 'Photo'   | |
 * | value    | string                 | —         | Relative URL ('' = none). |
 * | onChange | (url: string) => void  | —         | Called after a successful upload, or with '' on Remove. |
 * | aspect   | [number, number]       | [1, 1]    | Crop and preview shape (16:9 for covers). |
 * | icon     | IconName               | 'image-outline' | Placeholder icon. |
 * | error    | string                 | —         | Field error from the form/server. |
 * | onUploadingChange | (busy: boolean) => void | — | Lets the form disable Save while uploading. |
 * | testID   | string                 | —         | |
 */
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { colors, radius, spacing, typography } from '../../theme';
import { useUploadImage } from '../../hooks/admin/useMenu';
import { Button, type IconName } from '../ui';
import { RemoteImage } from './RemoteImage';
import { Pressable } from '../ui/Pressable';

export interface ImagePickerFieldProps {
  label?: string;
  value?: string;
  onChange: (url: string) => void;
  aspect?: [number, number];
  icon?: IconName;
  error?: string;
  onUploadingChange?: (busy: boolean) => void;
  testID?: string;
}

const MAX_BYTES = 3 * 1024 * 1024;

function extensionType(name: string) {
  const ext = name.split('.').pop()?.toLowerCase();
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  return 'image/jpeg';
}

export function ImagePickerField({
  label = 'Photo',
  value,
  onChange,
  aspect = [1, 1],
  icon = 'image-outline',
  error,
  onUploadingChange,
  testID = 'image-picker',
}: ImagePickerFieldProps) {
  const upload = useUploadImage();
  const [localError, setLocalError] = useState<string>();
  const busy = upload.isPending;
  const uploadError =
    upload.error instanceof Error ? upload.error.message : upload.error ? 'Upload failed' : undefined;
  const message = localError ?? uploadError ?? error;

  useEffect(() => {
    onUploadingChange?.(busy);
  }, [busy, onUploadingChange]);

  // The system photo picker needs no permission prompt.
  const pick = async () => {
    setLocalError(undefined);
    upload.reset();
    let result: ImagePicker.ImagePickerResult;
    try {
      result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect,
        quality: 0.7,
      });
    } catch {
      setLocalError('Could not open your photos. Try again.');
      return;
    }
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    if (asset.fileSize && asset.fileSize > MAX_BYTES) {
      setLocalError('Image must be 3 MB or smaller');
      return;
    }
    const name = asset.fileName || `photo-${Date.now()}.jpg`;
    const type = asset.mimeType || extensionType(name);
    upload.mutate(
      { uri: asset.uri, name, type },
      { onSuccess: ({ url }) => onChange(url) },
    );
  };

  return (
    <View style={styles.wrap} testID={testID}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        onPress={pick}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={value ? `Change ${label.toLowerCase()}` : `Upload ${label.toLowerCase()}`}
        accessibilityState={{ busy, disabled: busy }}
        style={({ pressed }) => [
          styles.frame,
          value ? { aspectRatio: aspect[0] / aspect[1] } : styles.empty,
          value && aspect[0] === aspect[1] && styles.square,
          !value && aspect[0] !== aspect[1] && { aspectRatio: aspect[0] / aspect[1], minHeight: 0 },
          message ? styles.frameError : null,
          pressed && styles.pressed,
        ]}
        testID={`${testID}-button`}
      >
        {value ? (
          <RemoteImage uri={value} icon={icon} rounded={radius.md} style={StyleSheet.absoluteFill} />
        ) : (
          <View style={styles.emptyBody} pointerEvents="none">
            <View style={styles.emptyIcon}>
              <Ionicons name={icon} size={24} color={colors.primaryText} />
            </View>
            <Text style={styles.addLabel}>Add photo</Text>
          </View>
        )}
        {busy ? (
          <View style={styles.overlay}>
            <ActivityIndicator color={colors.white} />
            <Text style={styles.overlayText}>
              Uploading{upload.progress > 0 ? ` ${Math.round(upload.progress * 100)}%` : '…'}
            </Text>
          </View>
        ) : null}
      </Pressable>
      {!value && !message ? <Text style={styles.hint}>JPEG, PNG or WebP, up to 3 MB</Text> : null}
      {message ? <Text style={styles.error}>{message}</Text> : null}
      {value && !busy ? (
        <View style={styles.actions}>
          <Button title="Change" variant="outline" size="sm" leftIcon="image-outline" onPress={pick} />
          <Button
            title="Remove"
            variant="ghost"
            size="sm"
            onPress={() => {
              setLocalError(undefined);
              upload.reset();
              onChange('');
            }}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  label: { ...typography.label, color: colors.charcoal },
  frame: {
    width: '100%',
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
    backgroundColor: colors.primarySoft,
  },
  square: { width: 160, alignSelf: 'flex-start' },
  frameError: { borderColor: colors.error, borderWidth: 1.5 },
  pressed: { opacity: 0.8 },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  overlayText: { ...typography.label, color: colors.white },
  empty: { minHeight: 132, alignItems: 'center', justifyContent: 'center' },
  emptyBody: { alignItems: 'center', gap: spacing.xs, padding: spacing.md },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addLabel: { ...typography.bodyMedium, color: colors.primaryText },
  hint: { ...typography.caption, color: colors.textSecondary },
  error: { ...typography.caption, color: colors.errorText },
  actions: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
});
