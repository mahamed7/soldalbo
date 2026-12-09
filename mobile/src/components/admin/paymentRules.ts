// Payment rules for the admin screens (mirror server/src/services/payment/payment.service.js).
import type { AdminPayment } from '../../api/adminPayments';

/** Required wording (PAYMENT_INTEGRATION_GUIDE §1). Shown in every confirm dialog. */
export const MANUAL_CHECK_NOTE =
  'Confirming is a manual check. The app does not verify payments automatically.';

/** Admin payment as GET /admin/payments/:id returns it (fields the shared type lacks). */
export type AdminPaymentDetail = AdminPayment & {
  reviewNote?: string;
  refundedAt?: string;
  createdAt?: string;
};

type PaymentLike = Pick<AdminPayment, 'method' | 'status'> & {
  order?: Pick<NonNullable<AdminPayment['order']>, 'status'>;
};

/** Which buttons the payment allows. */
export function paymentActions(p: PaymentLike) {
  const orderStatus = p.order?.status;
  return {
    /** Confirm / Reject a submitted ZAAD or eDahab reference. */
    canReview: p.status === 'submitted',
    /** Cash is confirmed when the order is ready for pickup or out for delivery. */
    canConfirmCash:
      p.method === 'cash' &&
      p.status === 'pending' &&
      (orderStatus === 'ready_for_pickup' || orderStatus === 'out_for_delivery'),
    /** Mark refunded: confirmed payment on a rejected or cancelled order. */
    canRefund: p.status === 'confirmed' && (orderStatus === 'rejected' || orderStatus === 'cancelled'),
  };
}
