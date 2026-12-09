import { useState } from 'react';
import { describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { QuantityStepper } from '../QuantityStepper';

// Icons are decorative here. The real module loads expo-font -> expo-asset, which Jest cannot
// resolve in this install (expo-asset is nested under node_modules/expo/node_modules).
jest.mock('@expo/vector-icons/Ionicons', () => ({ __esModule: true, default: () => null }));

function Controlled({ initial, min, max }: { initial: number; min?: number; max?: number }) {
  const [value, setValue] = useState(initial);
  return <QuantityStepper value={value} onChange={setValue} min={min} max={max} itemName="Bariis" />;
}

describe('QuantityStepper', () => {
  it('increases and decreases the value', async () => {
    const user = userEvent.setup();
    await render(<Controlled initial={2} />);

    await user.press(screen.getByRole('button', { name: 'Increase quantity of Bariis' }));
    expect(screen.getByLabelText('Quantity of Bariis: 3')).toHaveTextContent('3');

    await user.press(screen.getByRole('button', { name: 'Decrease quantity of Bariis' }));
    await user.press(screen.getByRole('button', { name: 'Decrease quantity of Bariis' }));
    expect(screen.getByLabelText('Quantity of Bariis: 1')).toHaveTextContent('1');
  });

  it('disables decrease at the minimum (default 1)', async () => {
    const onChange = jest.fn();
    const user = userEvent.setup();
    await render(<QuantityStepper value={1} onChange={onChange} />);

    const decrease = screen.getByRole('button', { name: 'Decrease quantity' });
    expect(decrease).toBeDisabled();
    await user.press(decrease);
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeEnabled();
  });

  it('disables increase at the maximum (default 50)', async () => {
    const onChange = jest.fn();
    const user = userEvent.setup();
    await render(<QuantityStepper value={50} onChange={onChange} />);

    const increase = screen.getByRole('button', { name: 'Increase quantity' });
    expect(increase).toBeDisabled();
    await user.press(increase);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('respects custom min and max', async () => {
    const user = userEvent.setup();
    await render(<Controlled initial={2} min={2} max={3} />);

    expect(screen.getByRole('button', { name: 'Decrease quantity of Bariis' })).toBeDisabled();
    await user.press(screen.getByRole('button', { name: 'Increase quantity of Bariis' }));
    expect(screen.getByLabelText('Quantity of Bariis: 3')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Increase quantity of Bariis' })).toBeDisabled();
  });

  it('turns decrease into a remove button at the minimum when onRemove is set', async () => {
    const onRemove = jest.fn();
    const onChange = jest.fn();
    const user = userEvent.setup();
    await render(
      <QuantityStepper value={1} onChange={onChange} onRemove={onRemove} itemName="Fresh mango juice" />,
    );

    expect(screen.queryByRole('button', { name: /Decrease/ })).not.toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Remove Fresh mango juice' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('shows decrease (not remove) above the minimum even with onRemove', async () => {
    const onChange = jest.fn();
    const user = userEvent.setup();
    await render(<QuantityStepper value={2} onChange={onChange} onRemove={() => {}} />);

    expect(screen.queryByRole('button', { name: 'Remove item' })).not.toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Decrease quantity' }));
    expect(onChange).toHaveBeenCalledWith(1);
  });

  it('disables both buttons when disabled', async () => {
    await render(<QuantityStepper value={3} onChange={() => {}} disabled />);
    expect(screen.getByRole('button', { name: 'Decrease quantity' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeDisabled();
  });
});
