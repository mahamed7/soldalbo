import { describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ReadyTimeSheet } from '../ReadyTimeSheet';

const metrics = {
  frame: { x: 0, y: 0, width: 360, height: 800 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
};

jest.mock('@expo/vector-icons/Ionicons', () => ({ __esModule: true, default: () => null }));

describe('ReadyTimeSheet', () => {
  it('offers 15/20/30/45/60 plus the usual time, preselects the usual time', async () => {
    const onAccept = jest.fn();
    const user = userEvent.setup();
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <ReadyTimeSheet visible orderNumber="SD-261206-0042" defaultMinutes={25} onAccept={onAccept} onClose={() => {}} />
      </SafeAreaProvider>,
    );
    for (const m of [15, 20, 25, 30, 45, 60]) expect(screen.getByTestId(`ready-time-${m}`)).toBeOnTheScreen();
    expect(screen.getByText('Accept · ready in 25 min')).toBeOnTheScreen();

    await user.press(screen.getByTestId('ready-time-45'));
    await user.press(screen.getByTestId('ready-time-accept'));
    expect(onAccept).toHaveBeenCalledWith(45);
  });
});
