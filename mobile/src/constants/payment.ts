import type { ColorName } from '../theme';

export const PAYMENT_METHODS = { ZAAD: 'zaad', EDAHAB: 'edahab', CASH: 'cash' } as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[keyof typeof PAYMENT_METHODS];

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  SUBMITTED: 'submitted',
  CONFIRMED: 'confirmed',
  REJECTED: 'rejected',
  REFUNDED: 'refunded',
} as const;
export type PaymentStatus = (typeof PAYMENT_STATUS)[keyof typeof PAYMENT_STATUS];

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  zaad: 'ZAAD',
  edahab: 'eDahab',
  cash: 'Cash',
};

// Never say a payment succeeded unless status === 'confirmed'.
export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; color: ColorName; soft: ColorName }
> = {
  pending: { label: 'Not paid yet', color: 'warningText', soft: 'warningSoft' },
  processing: { label: 'Waiting for approval', color: 'warningText', soft: 'warningSoft' },
  submitted: { label: 'Awaiting restaurant verification', color: 'warningText', soft: 'warningSoft' },
  confirmed: { label: 'Paid', color: 'successText', soft: 'successSoft' },
  rejected: { label: 'Payment rejected', color: 'errorText', soft: 'errorSoft' },
  refunded: { label: 'Refunded', color: 'textSecondary', soft: 'border' },
};
