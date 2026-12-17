// A9 Payment details (UI_UX_GUIDE §8, design/screens/admin/09-A9-payment.png, 10-A9b-confirm.png).
// Confirming is a manual check: the admin looks in their own merchant account first.
// Actions: Confirm / Reject (reason) while submitted; Confirm cash when a cash order is ready or
// out for delivery; Mark refunded (note) when confirmed and the order is rejected or cancelled.
import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { AppError } from '../../../src/api/client';
import {
  actionErrorMessage,
  adminRoutes,
  detailFor,
  InfoRow,
  MANUAL_CHECK_NOTE,
  paymentActions,
  ReasonDialog,
  type AdminPaymentDetail,
} from '../../../src/components/admin';
import {
  AppHeader,
  Banner,
  Button,
  Card,
  ConfirmDialog,
  Divider,
  ErrorState,
  LoadingState,
  MethodBadge,
  PaymentBadge,
  PriceText,
  Screen,
  StatusBadge,
  TextLink,
  useToast,
} from '../../../src/components/ui';
import { useAdminPayment, usePaymentActions } from '../../../src/hooks/admin';
import { PAYMENT_METHOD_LABEL } from '../../../src/constants/payment';
import { colors, layout, spacing, typography } from '../../../src/theme';
import { formatDateTime } from '../../../src/utils/formatDate';
import { formatMoney } from '../../../src/utils/formatMoney';
import { formatPhone } from '../../../src/utils/phone';

type Dialog = 'confirm' | 'reject' | 'refund' | null;

export default function PaymentDetails() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const toast = useToast();
  const payment = useAdminPayment(id);
  const actions = usePaymentActions(id);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [refreshing, setRefreshing] = useState(false);

  const header = <AppHeader variant="admin" safeTop title="Payment" />;
  const p = payment.data as AdminPaymentDetail | undefined;

  const onRefresh = async () => {
    setRefreshing(true);
    await payment.refetch();
    setRefreshing(false);
  };

  const fail = (err: unknown) => {
    setDialog(null);
    toast.error(actionErrorMessage(err, 'payment'));
    void payment.refetch();
  };

  if (payment.isPending) {
    return (
      <Screen scroll edges={['bottom', 'left', 'right']} header={header} statusBarStyle="light">
        <LoadingState variant="detail" label="Loading payment" />
      </Screen>
    );
  }

  if (!p) {
    const notFound = payment.error instanceof AppError && payment.error.status === 404;
    return (
      <Screen edges={['bottom', 'left', 'right']} header={header} statusBarStyle="light">
        <ErrorState
          title={notFound ? 'Payment not found' : undefined}
          error={payment.error}
          onRetry={notFound ? undefined : () => payment.refetch()}
          retrying={payment.isRefetching}
        />
      </Screen>
    );
  }

  const method = PAYMENT_METHOD_LABEL[p.method];
  const amount = formatMoney(p.amountCents);
  const orderNumber = p.order?.orderNumber ?? p.orderNumber;
  const { canReview, canConfirmCash, canRefund } = paymentActions(p);
  const attempts = p.attempts ?? [];
  const busy = actions.isBusy;

  const footer =
    canReview || canConfirmCash || canRefund ? (
      <View style={styles.footer}>
        {canReview ? (
          <>
            <Button
              title="Reject"
              variant="outline"
              onPress={() => setDialog('reject')}
              disabled={busy}
              style={styles.flex}
              fullWidth={false}
              testID="payment-reject"
            />
            <Button
              title="Confirm payment"
              onPress={() => setDialog('confirm')}
              disabled={busy}
              style={styles.confirm}
              fullWidth={false}
              testID="payment-confirm"
            />
          </>
        ) : canConfirmCash ? (
          <Button title="Confirm cash received" onPress={() => setDialog('confirm')} testID="payment-confirm" />
        ) : (
          <Button
            title="Mark refunded"
            variant="secondary"
            onPress={() => setDialog('refund')}
            testID="payment-refund"
          />
        )}
      </View>
    ) : undefined;

  return (
    <Screen
      scroll
      edges={['bottom', 'left', 'right']}
      header={header}
      footer={footer}
      statusBarStyle="light"
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
      }
      testID="admin-payment-details"
    >
      <Card style={styles.gap}>
        <View style={styles.badges}>
          <MethodBadge method={p.method} />
          <PaymentBadge
            status={p.status}
            method={p.method}
            fulfillmentType={p.order?.fulfillmentType}
            orderClosed={p.order?.status === 'rejected' || p.order?.status === 'cancelled'}
          />
        </View>
        <PriceText cents={p.amountCents} size="lg" />
        <Text style={styles.caption}>Order total{orderNumber ? ` for ${orderNumber}` : ''}</Text>
      </Card>

      <Card style={styles.gap}>
        {p.transactionRef ? (
          <View>
            <Text style={styles.caption}>Transaction reference</Text>
            <Text style={styles.ref} selectable testID="payment-ref">
              {p.transactionRef}
            </Text>
            <Text style={styles.hint}>Long-press the reference to copy it.</Text>
          </View>
        ) : (
          <Text style={styles.caption}>
            {p.method === 'cash'
              ? 'Cash: the customer pays on pickup or delivery.'
              : 'No reference yet. The customer has not sent one.'}
          </Text>
        )}
        <Divider />
        {p.payerPhone ? <InfoRow label="Paid from" value={formatPhone(p.payerPhone)} selectable /> : null}
        {p.order?.customer ? <InfoRow label="Customer" value={p.order.customer.name} /> : null}
        {p.order ? (
          <InfoRow
            label="Order"
            value={
              <TextLink
                label={`${p.order.orderNumber} ›`}
                onPress={() => router.push(adminRoutes.order(p.order!.id))}
                testID="payment-order-link"
              />
            }
          />
        ) : null}
        {p.order ? (
          <InfoRow label="Order status" value={<StatusBadge status={p.order.status} />} />
        ) : null}
        {p.submittedAt ? <InfoRow label="Submitted" value={formatDateTime(p.submittedAt)} /> : null}
        {p.reviewedAt ? <InfoRow label="Reviewed" value={formatDateTime(p.reviewedAt)} /> : null}
        {p.reviewNote ? <InfoRow label="Note" value={p.reviewNote} /> : null}
        {p.rejectionReason ? <InfoRow label="Rejected because" value={p.rejectionReason} /> : null}
      </Card>

      {attempts.length > 0 ? (
        <Card style={styles.gap}>
          <Text style={styles.cardTitle} accessibilityRole="header">
            Attempts
          </Text>
          {attempts.map((a, i) => (
            <View key={`${a.transactionRef}-${a.submittedAt}`} style={styles.attempt}>
              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor:
                      a.result === 'confirmed' ? colors.success : a.result === 'rejected' ? colors.error : colors.warning,
                  },
                ]}
              />
              <View style={styles.flex}>
                <Text style={styles.attemptText}>
                  Attempt {i + 1} · {formatDateTime(a.submittedAt)} · {a.transactionRef}
                </Text>
                <Text style={styles.caption}>
                  {a.result === 'confirmed' ? 'Confirmed' : a.result === 'rejected' ? 'Rejected' : 'Waiting for review'}
                  {a.reason ? ` · ${a.reason}` : ''}
                  {a.payerPhone ? ` · from ${formatPhone(a.payerPhone)}` : ''}
                </Text>
              </View>
            </View>
          ))}
        </Card>
      ) : null}

      {canReview ? (
        <Banner
          tone="warning"
          message={
            p.payInApp
              ? `SifaloPay could not confirm this payment automatically. Look up the reference in the SifaloPay business portal first.`
              : `Check your ${method} merchant account for this reference before confirming. ${MANUAL_CHECK_NOTE}`
          }
          testID="payment-guidance"
        />
      ) : canConfirmCash ? (
        <Banner tone="info" message="Confirm only when you have received the cash." />
      ) : canRefund ? (
        <Banner
          tone="info"
          message={
            p.payInApp
              ? 'Refund the customer in the SifaloPay business portal first, then mark the payment refunded here.'
              : 'Refund the customer outside the app first, then mark the payment refunded here.'
          }
        />
      ) : null}

      <ConfirmDialog
        visible={dialog === 'confirm'}
        title={`Confirm ${amount} received?`}
        message={
          p.method === 'cash'
            ? `Only confirm if you have received ${amount} in cash. The payment will show as paid in the customer's order tracker. ${MANUAL_CHECK_NOTE}`
            : `Only confirm if reference ${p.transactionRef ?? ''} for ${amount} is in your ${p.payInApp ? 'SifaloPay' : method} merchant account. The payment will show as paid in the customer's order tracker. ${MANUAL_CHECK_NOTE}`
        }
        confirmLabel="Yes, confirm"
        loading={actions.confirm.isPending}
        onCancel={() => setDialog(null)}
        onConfirm={() =>
          actions.confirm.mutate(undefined, {
            onSuccess: () => {
              setDialog(null);
              toast.success('Payment confirmed');
            },
            onError: fail,
          })
        }
        testID="confirm-payment-dialog"
      />
      <ReasonDialog
        visible={dialog === 'reject'}
        title="Reject this payment?"
        message="The customer sees the reason and can send a new reference."
        placeholder="e.g. Reference not found in our ZAAD account"
        confirmLabel="Reject payment"
        loading={actions.reject.isPending}
        error={detailFor(actions.reject.error, 'reason')}
        onCancel={() => setDialog(null)}
        onConfirm={(reason) =>
          actions.reject.mutate(reason, {
            onSuccess: () => {
              setDialog(null);
              toast.success('Payment rejected');
            },
            onError: fail,
          })
        }
        testID="reject-payment-dialog"
      />
      <ReasonDialog
        visible={dialog === 'refund'}
        title="Mark as refunded?"
        message={`Only after you have returned ${amount} to the customer.`}
        label="How and when did you refund?"
        placeholder="e.g. Sent back by ZAAD on 8 Dec"
        confirmLabel="Mark refunded"
        tone="primary"
        loading={actions.markRefunded.isPending}
        error={detailFor(actions.markRefunded.error, 'note')}
        onCancel={() => setDialog(null)}
        onConfirm={(note) =>
          actions.markRefunded.mutate(note, {
            onSuccess: () => {
              setDialog(null);
              toast.success('Marked as refunded');
            },
            onError: fail,
          })
        }
        testID="refund-dialog"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  confirm: { flex: 1.6 },
  content: { gap: layout.cardGap },
  gap: { gap: spacing.sm },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  caption: { ...typography.caption, color: colors.textSecondary },
  hint: { ...typography.label, color: colors.textMuted },
  ref: { ...typography.h2, color: colors.charcoal, letterSpacing: 1 },
  cardTitle: { ...typography.h3, color: colors.charcoal },
  attempt: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 7 },
  attemptText: { ...typography.body, color: colors.charcoal },
  footer: { flexDirection: 'row', gap: spacing.sm },
});
