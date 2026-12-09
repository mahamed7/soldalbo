import { useState } from 'react';
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { TextField } from '../TextField';
import { PasswordField } from '../PasswordField';
import { PhoneField } from '../PhoneField';

// Icons are decorative here. The real module loads expo-font -> expo-asset, which Jest cannot
// resolve in this install (expo-asset is nested under node_modules/expo/node_modules).
jest.mock('@expo/vector-icons/Ionicons', () => ({ __esModule: true, default: () => null }));

function ControlledField(props: { onChangeText?: (t: string) => void; maxLength?: number }) {
  const [value, setValue] = useState('');
  return (
    <TextField
      label="Full name"
      value={value}
      maxLength={props.maxLength}
      showCount={Boolean(props.maxLength)}
      onChangeText={(t) => {
        setValue(t);
        props.onChangeText?.(t);
      }}
    />
  );
}

describe('TextField', () => {
  it('labels the input and reports typed text', async () => {
    const onChangeText = jest.fn();
    const user = userEvent.setup();
    await render(<ControlledField onChangeText={onChangeText} />);

    expect(screen.getByText('Full name')).toBeOnTheScreen();
    const input = screen.getByLabelText('Full name');
    await user.type(input, 'Amina');
    expect(input).toHaveDisplayValue('Amina');
    expect(onChangeText).toHaveBeenLastCalledWith('Amina');
  });

  it('shows helper text when there is no error', async () => {
    await render(<TextField label="Email" helperText="We only use it for receipts" />);
    expect(screen.getByText('We only use it for receipts')).toBeOnTheScreen();
  });

  it('replaces the helper text with the error and announces it', async () => {
    await render(
      <TextField label="Email" helperText="We only use it for receipts" error="Enter a valid email" />,
    );
    expect(screen.queryByText('We only use it for receipts')).not.toBeOnTheScreen();
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email');
  });

  it('forwards focus and blur (used by react-hook-form validation on blur)', async () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    await render(<TextField label="Phone or email" onFocus={onFocus} onBlur={onBlur} />);

    const input = screen.getByLabelText('Phone or email');
    await fireEvent(input, 'focus');
    await fireEvent(input, 'blur');
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('is not editable when disabled', async () => {
    await render(<TextField label="Restaurant" value="Barwaaqo Kitchen" disabled />);
    const input = screen.getByLabelText('Restaurant');
    expect(input).toBeDisabled();
    expect(input).toHaveProp('editable', false);
  });

  it('shows a character counter when showCount and maxLength are set', async () => {
    const user = userEvent.setup();
    await render(<ControlledField maxLength={200} />);
    expect(screen.getByText('0/200')).toBeOnTheScreen();
    await user.type(screen.getByLabelText('Full name'), 'Hodan');
    expect(screen.getByText('5/200')).toBeOnTheScreen();
  });
});

describe('PasswordField', () => {
  it('hides the password until the eye toggle is pressed', async () => {
    const user = userEvent.setup();
    await render(<PasswordField value="sodalbo2026" onChangeText={() => {}} />);

    const input = screen.getByLabelText('Password');
    expect(input).toHaveProp('secureTextEntry', true);

    await user.press(screen.getByRole('button', { name: 'Show password' }));
    expect(screen.getByLabelText('Password')).toHaveProp('secureTextEntry', false);

    await user.press(screen.getByRole('button', { name: 'Hide password' }));
    expect(screen.getByLabelText('Password')).toHaveProp('secureTextEntry', true);
  });
});

describe('PhoneField', () => {
  it('shows the fixed +252 prefix and uses the phone keypad', async () => {
    await render(<PhoneField value="" onChangeText={() => {}} />);
    // The chip is hidden from screen readers; the input's hint says it instead.
    expect(screen.getByText('+252', { includeHiddenElements: true })).toBeOnTheScreen();
    const input = screen.getByLabelText('Phone number');
    expect(input).toHaveProp('keyboardType', 'phone-pad');
    expect(input).toHaveProp('accessibilityHint', 'Country code +252 is added for you');
  });
});
