/**
 * PaymentPanel — the payment part of Confirmation (C11) and Tracking (C12).
 *
 * - Cash: "Pay $12.50 in cash on pickup/delivery" (or the confirmed / refunded state).
 * - ZAAD / eDahab, payment pending or rejected: instructions with the EXACT total and the
 *   restaurant's merchant number (from the API, never hard-coded), steps, then a form for the
 *   transaction reference + the phone paid from → ordersApi.submitPaymentReference.
 *   Rejected shows the reason above the form so the customer can resubmit.
 * - submitted: "Awaiting restaurant verification" — never "paid".
 * - payInApp (SifaloPay): asks only for the wallet number → ordersApi.pay, then `processing`
 *   while the customer approves on the phone. No merchant number and no reference.
 * - confirmed: "Paid". This is the ONLY state that says paid.
 * - A 409 CONFLICT on the reference → field error "This reference was already used".
 *
 * | Prop    | Type       | Default | Notes |
 * |---------|------------|---------|-------|
 * | order   | Order      | —       | Must include `payment`. |
 * | onLater | () => void | —       | Shows an "I'll do it later" link under the form (Confirmation). |
 * | testID  | string     | 'payment-panel' | |
 */
import { useState, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { StyleSheet, Text, View } from 'react-native';
import { AppError } from '../../api/client';
import { PAYMENT_METHOD_LABEL } from '../../constants/payment';
import { customerKeys } from '../../hooks/customer/keys';
import { usePayInApp, useSubmitPaymentReference } from '../../hooks/customer/useOrders';
import { useAuth } from '../../hooks/useAuth';
import { colors, fonts, radius, spacing, typography } from '../../theme';
import type { Order } from '../../types/api';
import { formatMoney } from '../../utils/formatMoney';
import { formatPhone, normalizePhone } from '../../utils/phone';
import {
  Banner,
  Button,
  GENERIC_ERROR,
  MethodBadge,
  PaymentBadge,
  PhoneField,
  phoneSchema,
  TextField,
  TextLink,
  useToast,
} from '../ui';

const schema = z.object({
  transactionRef: z
    .string()
    .trim()
    .min(1, 'Enter the transaction reference')
    .regex(/^[A-Za-z0-9-]{4,40}$/, 'Enter the reference from your payment SMS (4–40 letters or digits)'),
  payerPhone: phoneSchema,
});
type FormValues = z.infer<typeof schema>;

/** "+252634000001" → "634000001" for the PhoneField (which shows +252 itself). */
const localPart = (phone?: string) => (phone ?? '').replace(/^\+252/, '');

function ReferenceForm({ order, onLater }: { order: Order; onLater?: () => void }) {
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const submit = useSubmitPaymentReference(order.id);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      transactionRef: '',
      payerPhone: localPart(order.payment.payerPhone ?? user?.phone),
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await submit.mutateAsync({
        transactionRef: values.transactionRef.trim().toUpperCase(),
        payerPhone: normalizePhone(values.payerPhone) ?? values.payerPhone,
      });
      toast.success('Reference sent. The restaurant will verify it.');
    } catch (err) {
      if (!(err instanceof AppError)) return setFormError(GENERIC_ERROR);
      if (err.code === 'CONFLICT') {
        setError('transactionRef', { type: 'server', message: 'This reference was already used' }, { shouldFocus: true });
        return;
      }
      if (err.code === 'INVALID_STATUS_TRANSITION') {
        // The payment or order changed meanwhile (e.g. already submitted, order cancelled).
        void queryClient.invalidateQueries({ queryKey: customerKeys.order(order.id) });
      }
      let mapped = 0;
      for (const d of err.details ?? []) {
        if (d.path === 'transactionRef' || d.path === 'payerPhone') {
          setError(d.path, { type: 'server', message: d.message }, { shouldFocus: mapped === 0 });
          mapped += 1;
        }
      }
      if (mapped === 0) setFormError(err.message || GENERIC_ERROR);
    }
  });

  return (
    <View style={styles.form}>
      <Controller
        control={control}
        name="transactionRef"
        render={({ field: { value, onChange, onBlur, ref } }) => (
          <TextField
            ref={ref}
            label="Transaction reference"
            placeholder="e.g. 7XK2M9QP4"
            value={value}
            onChangeText={(t) => onChange(t.toUpperCase())}
            onBlur={onBlur}
            error={errors.transactionRef?.message}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={40}
            helperText="It's in the confirmation SMS you received after paying."
            testID="payment-ref"
          />
        )}
      />
      <Controller
        control={control}
        name="payerPhone"
        render={({ field: { value, onChange, onBlur, ref } }) => (
          <PhoneField
            ref={ref}
            label="Phone you paid from"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.payerPhone?.message}
            testID="payment-phone"
          />
        )}
      />
      {formError ? <Banner tone="error" message={formError} testID="payment-error" /> : null}
      <Button
        title="Submit payment reference"
        onPress={() => onSubmit()}
        loading={isSubmitting}
        testID="payment-submit"
      />
      {onLater ? (
        <TextLink label="I'll do it later" onPress={onLater} style={styles.later} testID="payment-later" />
      ) : null}
    </View>
  );
}

const paySchema = z.object({ payerPhone: phoneSchema });

/** SifaloPay: one wallet number and one button. */
function PayForm({ order, onLater }: { order: Order; onLater?: () => void }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const pay = usePayInApp(order.id);
  const [formError, setFormError] = useState<string | null>(null);
  const methodLabel = PAYMENT_METHOD_LABEL[order.paymentMethod];
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof paySchema>>({
    resolver: zodResolver(paySchema),
    mode: 'onTouched',
    defaultValues: { payerPhone: localPart(order.payment.payerPhone ?? user?.phone) },
  });

  const onSubmit = handleSubmit(async ({ payerPhone }) => {
    setFormError(null);
    try {
      await pay.mutateAsync({ payerPhone: normalizePhone(payerPhone) ?? payerPhone });
    } catch (err) {
      // The request may have arrived even when the answer did not: show the real state.
      void queryClient.invalidateQueries({ queryKey: customerKeys.order(order.id) });
      if (!(err instanceof AppError)) return setFormError(GENERIC_ERROR);
      const detail = err.details?.find((d) => d.path === 'payerPhone');
      if (detail) setError('payerPhone', { type: 'server', message: detail.message }, { shouldFocus: true });
      else setFormError(err.message || GENERIC_ERROR);
    }
  });

  return (
    <View style={styles.form}>
      <Controller
        control={control}
        name="payerPhone"
        render={({ field: { value, onChange, onBlur, ref } }) => (
          <PhoneField
            ref={ref}
            label={`${methodLabel} number to pay from`}
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.payerPhone?.message}
            testID="pay-phone"
          />
        )}
      />
      {formError ? <Banner tone="error" message={formError} testID="pay-error" /> : null}
      <Button
        title={`Pay ${formatMoney(order.totalCents)} with ${methodLabel}`}
        onPress={() => onSubmit()}
        loading={isSubmitting}
        testID="pay-submit"
      />
      {onLater ? (
        <TextLink label="I'll do it later" onPress={onLater} style={styles.later} testID="payment-later" />
      ) : null}
    </View>
  );
}

export function PaymentPanel({
  order,
  onLater,
  testID = 'payment-panel',
}: {
  order: Order;
  onLater?: () => void;
  testID?: string;
}) {
  const payment = order.payment;
  const method = payment?.method ?? order.paymentMethod;
  const status = payment?.status ?? order.paymentStatus;
  const total = formatMoney(order.totalCents);
  const methodLabel = PAYMENT_METHOD_LABEL[method];
  const orderStopped = order.status === 'rejected' || order.status === 'cancelled';

  const header = (
    <View style={styles.header}>
      <MethodBadge method={method} />
      <PaymentBadge
        status={status}
        method={method}
        fulfillmentType={order.fulfillmentType}
        orderClosed={orderStopped}
      />
    </View>
  );

  let body: ReactNode;

  if (status === 'confirmed') {
    body = (
      <Banner
        tone="success"
        title="Paid"
        message={`${payment?.payInApp ? 'We received' : `${order.restaurant.name} confirmed`} your payment of ${total}${
          payment?.transactionRef ? ` (ref ${payment.transactionRef})` : ''
        }.`}
      />
    );
  } else if (status === 'refunded') {
    body = <Banner tone="neutral" title="Refunded" message={`The restaurant marked ${total} as refunded.`} />;
  } else if (method === 'cash') {
    body = orderStopped ? (
      <Text style={styles.text}>No payment needed for this order.</Text>
    ) : (
      <Text style={styles.text}>
        Pay <Text style={styles.strong}>{total}</Text> in cash on{' '}
        {order.fulfillmentType === 'delivery' ? 'delivery' : 'pickup'}.
      </Text>
    );
  } else if (status === 'processing') {
    body = (
      <Banner
        tone="info"
        title="Approve the payment on your phone"
        message={`We sent a request for ${total}${
          payment?.payerPhone ? ` to ${formatPhone(payment.payerPhone)}` : ''
        }. Enter your ${methodLabel} PIN there. This can take a minute or two, so please don't pay again.`}
        testID="payment-processing"
      />
    );
  } else if (status === 'submitted' && payment?.payInApp) {
    body = (
      <Banner
        tone="warning"
        title="Checking your payment"
        message={`We couldn't confirm your payment automatically. ${order.restaurant.name} will check it. Please don't pay again.`}
        testID="payment-submitted"
      />
    );
  } else if (status === 'submitted') {
    body = (
      <Banner
        tone="warning"
        title="Awaiting restaurant verification"
        message={`You sent reference ${payment?.transactionRef ?? ''}${
          payment?.payerPhone ? ` from ${formatPhone(payment.payerPhone)}` : ''
        }. ${order.restaurant.name} will check it against their ${methodLabel} account.`}
        testID="payment-submitted"
      />
    );
  } else if (orderStopped) {
    body = <Text style={styles.text}>No payment needed: this order was {order.status}.</Text>;
  } else if (payment?.payInApp) {
    body = (
      <View style={styles.pending}>
        {status === 'rejected' ? (
          <Banner
            tone="error"
            title="Payment didn't go through"
            message={payment.rejectionReason ?? 'Please try again.'}
            testID="payment-rejected"
          />
        ) : null}
        <Text style={styles.text}>
          Enter your {methodLabel} number. You&apos;ll get a request for <Text style={styles.strong}>{total}</Text> on
          that phone to approve with your PIN.
        </Text>
        <PayForm order={order} onLater={onLater} />
      </View>
    );
  } else {
    // pending or rejected: instructions + form.
    body = (
      <View style={styles.pending}>
        {status === 'rejected' ? (
          <Banner
            tone="error"
            title="Payment rejected"
            message={`${payment?.rejectionReason ?? 'The restaurant could not verify your reference.'} Check the reference and send it again.`}
            testID="payment-rejected"
          />
        ) : null}
        <Text style={styles.text}>
          Send <Text style={styles.strong}>{total}</Text> via {methodLabel} to the restaurant&apos;s merchant
          number, then enter your transaction reference below.
        </Text>
        <View style={styles.merchant}>
          <Text style={styles.merchantLabel}>Merchant number · {order.restaurant.name}</Text>
          {payment?.merchantNumber ? (
            <Text style={styles.merchantNumber} selectable accessibilityLabel={`Merchant number ${payment.merchantNumber}`}>
              {payment.merchantNumber}
            </Text>
          ) : (
            <Text style={styles.text}>Call the restaurant for their merchant number.</Text>
          )}
          {payment?.merchantNumber ? <Text style={styles.hint}>Long-press the number to copy it.</Text> : null}
        </View>
        <View style={styles.steps}>
          <Text style={styles.step}>1. Open {methodLabel} on your phone and choose to pay a merchant.</Text>
          <Text style={styles.step}>2. Send exactly {total} to the merchant number above.</Text>
          <Text style={styles.step}>3. Enter the reference from the confirmation SMS here.</Text>
        </View>
        <ReferenceForm order={order} onLater={onLater} />
      </View>
    );
  }

  return (
    <View style={styles.panel} testID={testID}>
      {header}
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: spacing.sm },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: spacing.xs },
  pending: { gap: spacing.sm },
  text: { ...typography.body, color: colors.charcoal },
  strong: { fontFamily: fonts.semibold },
  merchant: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xxs,
  },
  merchantLabel: { ...typography.caption, color: colors.textSecondary },
  merchantNumber: { ...typography.h2, color: colors.charcoal, letterSpacing: 1 },
  hint: { ...typography.label, color: colors.textSecondary },
  steps: { gap: spacing.xxs },
  step: { ...typography.caption, color: colors.textSecondary },
  form: { gap: spacing.md },
  later: { alignSelf: 'center' },
});
