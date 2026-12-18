import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import type { NotificationList } from '../../api/notifications';
import { NotificationBell } from '../NotificationBell';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NotificationsScreen } from '../NotificationsScreen';

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const renderScreen = () =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <NotificationsScreen />
    </SafeAreaProvider>,
  );

let mockData: NotificationList | undefined;
const mockMarkRead = jest.fn();
const mockPush = jest.fn();
let mockRole: 'customer' | 'admin' = 'customer';

jest.mock('../../hooks/useNotifications', () => ({
  useNotifications: () => ({ data: mockData, isPending: !mockData, isError: false, refetch: jest.fn() }),
  useMarkNotificationsRead: () => ({ mutate: mockMarkRead }),
}));
jest.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'u1', role: mockRole } }) }));
jest.mock('expo-router', () => ({ router: { push: (...a: unknown[]) => mockPush(...a), back: jest.fn() } }));
jest.mock('@expo/vector-icons/Ionicons', () => ({ __esModule: true, default: () => null }));

const note = (over: Partial<NotificationList['notifications'][number]> = {}) => ({
  id: 'n1',
  type: 'order_accepted',
  title: 'Order accepted',
  body: 'Barwaaqo Kitchen accepted order SD-261218-0001.',
  orderId: 'o1',
  orderNumber: 'SD-261218-0001',
  read: false,
  createdAt: new Date().toISOString(),
  ...over,
});

beforeEach(() => {
  mockMarkRead.mockClear();
  mockPush.mockClear();
  mockRole = 'customer';
});

describe('NotificationBell', () => {
  it('shows the unread count, and no count when everything is read', async () => {
    mockData = { notifications: [note()], unread: 3 };
    const view = await render(<NotificationBell onPress={jest.fn()} />);
    expect(screen.getByText('3')).toBeOnTheScreen();
    expect(screen.getByLabelText('Notifications, 3 unread')).toBeOnTheScreen();

    mockData = { notifications: [note({ read: true })], unread: 0 };
    await view.rerender(<NotificationBell onPress={jest.fn()} />);
    expect(screen.queryByTestId('notification-bell-count')).toBeNull();
  });
});

describe('NotificationsScreen', () => {
  it('opens the order and marks the notification read', async () => {
    mockData = { notifications: [note()], unread: 1 };
    await renderScreen();
    await userEvent.setup().press(screen.getByTestId('notification-n1'));
    expect(mockMarkRead).toHaveBeenCalledWith(['n1']);
    expect(mockPush).toHaveBeenCalledWith('/(customer)/order/o1');
  });

  it('sends admins to the admin order screen, and can mark all read', async () => {
    mockRole = 'admin';
    mockData = { notifications: [note({ id: 'n2', title: 'New order', orderId: 'o2' })], unread: 1 };
    await renderScreen();
    const user = userEvent.setup();
    await user.press(screen.getByTestId('notification-n2'));
    expect(mockPush).toHaveBeenCalledWith('/(admin)/orders/o2');
    await user.press(screen.getByTestId('notifications-read-all'));
    expect(mockMarkRead).toHaveBeenLastCalledWith(undefined);
  });

  it('explains an empty list', async () => {
    mockData = { notifications: [], unread: 0 };
    await renderScreen();
    expect(screen.getByText('No notifications yet')).toBeOnTheScreen();
  });
});
