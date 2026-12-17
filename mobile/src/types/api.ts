// Shapes from docs/API_DOCUMENTATION.md §1. Money is integer cents, ids are strings,
// dates are ISO strings.
import type { FulfillmentType, OrderStatus } from '../constants/orderStatus';
import type { PaymentMethod, PaymentStatus } from '../constants/payment';

export type Role = 'customer' | 'admin';

export interface ApiMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: ApiMeta;
}

export interface ApiErrorDetail {
  path: string;
  message: string;
}

export interface ApiFailure {
  success: false;
  error: { code: string; message: string; details?: ApiErrorDetail[] };
}

export interface Address {
  id: string;
  label: string;
  city: string;
  district: string;
  street?: string;
  landmark: string;
  notes?: string;
  isDefault: boolean;
}

export interface User {
  id: string;
  name: string;
  phone: string;
  email?: string;
  role: Role;
  restaurant?: string;
  addresses?: Address[];
  createdAt: string;
}

export interface RestaurantSummary {
  id: string;
  name: string;
  slug: string;
  coverImageUrl: string;
  logoUrl: string;
  cuisines: string[];
  rating: { average: number; count: number };
  avgPrepMinutes: number;
  pickupEnabled: boolean;
  deliveryEnabled: boolean;
  deliveryFeeCents: number;
  isOpenNow: boolean;
  isFeatured: boolean;
  address: { district?: string; city?: string };
}

export interface OpeningHour {
  day: number;
  open: string;
  close: string;
  closed: boolean;
}

export interface Restaurant extends Omit<RestaurantSummary, 'address'> {
  description: string;
  phone: string;
  email?: string;
  address: { city?: string; district?: string; street?: string; landmark?: string };
  openingHours: OpeningHour[];
  isAcceptingOrders: boolean;
  minOrderCents: number;
  deliveryAreaNote?: string;
  paymentMethods: {
    zaad: { enabled: boolean; merchantNumber?: string };
    edahab: { enabled: boolean; merchantNumber?: string };
    cash: { enabled: boolean };
  };
  menuCategories: { id: string; name: string; sortOrder: number }[];
}

export interface MenuItem {
  id: string;
  restaurant: string;
  restaurantName?: string;
  categoryId: string;
  name: string;
  description: string;
  priceCents: number;
  compareAtPriceCents?: number;
  imageUrl: string;
  isAvailable: boolean;
}

export interface OrderItem {
  menuItem: string;
  name: string;
  imageUrl: string;
  unitPriceCents: number;
  quantity: number;
  specialInstructions: string;
  lineTotalCents: number;
}

export interface Payment {
  id: string;
  orderId: string;
  orderNumber?: string;
  method: PaymentMethod;
  amountCents: number;
  currency: 'USD';
  status: PaymentStatus;
  transactionRef?: string;
  payerPhone?: string;
  submittedAt?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  merchantNumber?: string;
  /** The customer pays inside the app (SifaloPay) instead of sending a reference. */
  payInApp?: boolean;
  attempts?: {
    transactionRef: string;
    payerPhone: string;
    submittedAt: string;
    result: string;
    reason?: string;
  }[];
}

export interface Order {
  id: string;
  orderNumber: string;
  restaurant: { id: string; name: string; phone: string; logoUrl: string };
  customer?: { id: string; name: string; phone: string };
  items: OrderItem[];
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  fulfillmentType: FulfillmentType;
  deliveryAddress?: Omit<Address, 'id' | 'isDefault'>;
  contact: { name: string; phone: string };
  customerNote?: string;
  status: OrderStatus;
  statusHistory?: { status: OrderStatus; at: string; byRole: string; note?: string }[];
  estimatedReadyAt?: string;
  rejectionReason?: string;
  cancellationReason?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  payment: Payment;
  rating?: number;
  createdAt: string;
  completedAt?: string;
}

export interface AuthResult {
  user: User;
  restaurant?: RestaurantSummary;
  accessToken: string;
  refreshToken: string;
}
