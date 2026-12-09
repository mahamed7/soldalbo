// Messages for failed admin actions (shown in toasts).
import { AppError } from '../../api/client';
import { GENERIC_ERROR } from '../ui/form';

/** True when the server says the order/payment moved on meanwhile (409 INVALID_STATUS_TRANSITION). */
export const isStaleState = (err: unknown) =>
  err instanceof AppError && err.code === 'INVALID_STATUS_TRANSITION';

export function actionErrorMessage(err: unknown, kind: 'order' | 'payment' = 'order'): string {
  if (!(err instanceof AppError)) return GENERIC_ERROR;
  if (err.code === 'INVALID_STATUS_TRANSITION') {
    return kind === 'order' ? 'This order changed, refreshing' : 'This payment changed, refreshing';
  }
  if (err.code === 'PAYMENT_NOT_CONFIRMED') {
    return err.message || 'Confirm the payment before completing the order';
  }
  return err.message || GENERIC_ERROR;
}

/** First server detail for a path, e.g. the reason field of a reject request. */
export function detailFor(err: unknown, path: string): string | undefined {
  if (!(err instanceof AppError)) return undefined;
  return err.details?.find((d) => d.path === path)?.message;
}
