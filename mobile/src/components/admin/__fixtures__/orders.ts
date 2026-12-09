// Test data shaped like the API (no real phone or merchant numbers).
import type { Order } from '../../../types/api';

export function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 'o1',
    orderNumber: 'SD-261206-0042',
    restaurant: { id: 'r1', name: 'Test Kitchen', phone: '+252630000000', logoUrl: '' },
    customer: { id: 'c1', name: 'Amina Yusuf', phone: '+252630000001' },
    items: [
      {
        menuItem: 'm1',
        name: 'Bariis iskukaris',
        imageUrl: '',
        unitPriceCents: 500,
        quantity: 2,
        specialInstructions: 'Extra banana, please',
        lineTotalCents: 1000,
      },
      {
        menuItem: 'm2',
        name: 'Fresh mango juice',
        imageUrl: '',
        unitPriceCents: 150,
        quantity: 1,
        specialInstructions: '',
        lineTotalCents: 150,
      },
    ],
    subtotalCents: 1150,
    deliveryFeeCents: 100,
    totalCents: 1250,
    fulfillmentType: 'delivery',
    deliveryAddress: { label: 'Home', city: 'Borama', district: 'Sheikh Osman', landmark: 'Near the mosque' },
    contact: { name: 'Amina Yusuf', phone: '+252630000001' },
    status: 'pending',
    paymentMethod: 'zaad',
    paymentStatus: 'pending',
    payment: {
      id: 'p1',
      orderId: 'o1',
      method: 'zaad',
      amountCents: 1250,
      currency: 'USD',
      status: 'pending',
    },
    createdAt: '2026-12-08T10:00:00.000Z',
    ...overrides,
  };
}
