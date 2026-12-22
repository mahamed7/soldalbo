// NativeWind drops a style passed to Pressable as a function, which removed the background, border
// and layout of every chip, tappable card and list row on the phone. These tests keep them visible.
import { StyleSheet } from 'react-native';
import { describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { colors } from '../../../theme';
import { Card } from '../Card';
import { Chip } from '../Chip';

// NativeWind skips this registration when NODE_ENV is "test", which hid the bug from Jest.
jest.requireActual('react-native-css-interop/dist/runtime/components');

const styleOf = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style);

describe('tappable components keep their style', () => {
  it('Chip has a border, side padding and a fill', async () => {
    await render(<Chip label="Pickup" onPress={() => {}} testID="chip" />);
    expect(styleOf('chip')).toMatchObject({
      flexDirection: 'row',
      borderWidth: 1,
      paddingHorizontal: 16,
      backgroundColor: colors.surface,
    });
  });

  it('Card with onPress has the same box as a plain card', async () => {
    await render(<Card onPress={() => {}} style={{ flex: 1 }} testID="card" />);
    expect(styleOf('card')).toMatchObject({ flex: 1, padding: 16, backgroundColor: colors.surface });
  });
});
