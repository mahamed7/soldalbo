import type { ComponentProps } from 'react';
import type Ionicons from '@expo/vector-icons/Ionicons';

/** Any Ionicons glyph name. Use the outline style (`*-outline`) except for active tabs. */
export type IconName = ComponentProps<typeof Ionicons>['name'];

/** Extra touch area that brings a visual control of `size` dp up to the 48 dp minimum. */
export function hitSlopFor(size: number, min = 48) {
  const pad = Math.max(0, Math.ceil((min - size) / 2));
  return { top: pad, bottom: pad, left: pad, right: pad };
}
