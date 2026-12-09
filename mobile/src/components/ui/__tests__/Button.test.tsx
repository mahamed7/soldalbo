import { describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { Button } from '../Button';

// Icons are decorative here. The real module loads expo-font -> expo-asset, which Jest cannot
// resolve in this install (expo-asset is nested under node_modules/expo/node_modules).
jest.mock('@expo/vector-icons/Ionicons', () => ({ __esModule: true, default: () => null }));

describe('Button', () => {
  it('renders its title as an accessible button and calls onPress', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await render(<Button title="Log in" onPress={onPress} />);

    const button = screen.getByRole('button', { name: 'Log in' });
    expect(button).toBeEnabled();
    await user.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress when disabled', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await render(<Button title="Log in" onPress={onPress} disabled />);

    const button = screen.getByRole('button', { name: 'Log in' });
    expect(button).toBeDisabled();
    await user.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('shows a spinner, reports busy and ignores presses while loading', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await render(<Button title="Log in" onPress={onPress} loading testID="submit" />);

    const button = screen.getByRole('button', { name: 'Log in' });
    expect(button).toBeBusy();
    expect(button).toBeDisabled();
    expect(screen.getByTestId('submit-spinner')).toBeOnTheScreen();
    await user.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('keeps the label in the layout while loading so the width does not change', async () => {
    await render(<Button title="Place order" loading onPress={() => {}} />);
    // The label is still rendered (hidden with opacity) under the spinner.
    expect(screen.getByText('Place order')).toBeOnTheScreen();
  });

  it('uses a custom accessibility label when given', async () => {
    await render(<Button title="+" accessibilityLabel="Add Bariis to cart" onPress={() => {}} />);
    expect(screen.getByRole('button', { name: 'Add Bariis to cart' })).toBeOnTheScreen();
  });

  it.each(['primary', 'secondary', 'outline', 'ghost', 'danger'] as const)(
    'renders the %s variant',
    async (variant) => {
      await render(<Button title={variant} variant={variant} size="sm" leftIcon="add" onPress={() => {}} />);
      expect(screen.getByRole('button', { name: variant })).toBeEnabled();
    },
  );
});
