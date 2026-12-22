import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { FulfillmentToggle } from '../FulfillmentToggle';

jest.mock('@expo/vector-icons/Ionicons', () => ({ __esModule: true, default: () => null }));

describe('FulfillmentToggle', () => {
  it('selects delivery when offered', async () => {
    const onChange = jest.fn();
    await render(<FulfillmentToggle value="pickup" onChange={onChange} pickupEnabled deliveryEnabled />);
    await fireEvent.press(screen.getByTestId('fulfillment-delivery'));
    expect(onChange).toHaveBeenCalledWith('delivery');
  });

  it('does not select delivery when it is not offered', async () => {
    const onChange = jest.fn();
    await render(<FulfillmentToggle value="pickup" onChange={onChange} pickupEnabled deliveryEnabled={false} />);
    await fireEvent.press(screen.getByTestId('fulfillment-delivery'));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('Not offered')).toBeOnTheScreen();
  });
});
