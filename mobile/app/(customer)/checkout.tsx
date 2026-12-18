// C10 Checkout (UI_UX_GUIDE §7) for ONE restaurant's basket (param restaurantId); other baskets
// stay in the cart. Cards: 1) Contact (prefilled, editable); 2) How do you want it?
// Pickup / Delivery limited to what the restaurant offers — pickup shows the restaurant address,
// delivery needs a saved address (district + landmark) or a new one; 3) Payment — only the
// restaurant's enabled methods; 4) Order summary — items, subtotal, delivery fee, total and the
// minimum-order rule. Sticky "Place order · $12.50".
//
// Placing an order: ONE Idempotency-Key per checkout attempt, reused when retrying after a network
// error, so a double tap or a retry never creates two orders. Error codes RESTAURANT_CLOSED,
// ITEM_UNAVAILABLE (marks cart lines), MIN_ORDER_NOT_MET, FULFILLMENT_NOT_AVAILABLE and
// PAYMENT_METHOD_NOT_AVAILABLE get their own messages.
import { useEffect, useMemo, useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { AppError } from '../../src/api/client';
import { MAX_ADDRESSES } from '../../src/api/profile';
import { newIdempotencyKey, type PlaceOrderBody } from '../../src/api/orders';
import {
  clearPendingOrderAttempt,
  loadPendingOrderAttempt,
  orderCartFingerprint,
  savePendingOrderAttempt,
  type PendingOrderAttempt,
} from '../../src/api/pendingOrderStore';
import {
  AppHeader,
  Banner,
  Button,
  Card,
  Divider,
  EmptyState,
  ErrorState,
  LoadingState,
  PhoneField,
  PriceText,
  RadioCard,
  Screen,
  Skeleton,
  TextField,
  TextLink,
} from '../../src/components/ui';
import {
  FulfillmentToggle,
  OfflineBanner,
  PaymentMethodOption,
  isNetworkError,
  pluralize,
} from '../../src/components/customer';
import type { FulfillmentType } from '../../src/constants/orderStatus';
import type { PaymentMethod } from '../../src/constants/payment';
import { useRestaurant } from '../../src/hooks/customer/useCatalog';
import { usePlaceOrder } from '../../src/hooks/customer/useOrders';
import { useAddresses } from '../../src/hooks/customer/useProfile';
import { useAuth } from '../../src/hooks/useAuth';
import { useCart } from '../../src/store/CartContext';
import { colors, fonts, spacing, typography } from '../../src/theme';
import type { Address, ApiErrorDetail, Restaurant } from '../../src/types/api';
import { formatMoney } from '../../src/utils/formatMoney';
import { formatPhone, normalizePhone } from '../../src/utils/phone';

interface Problem {
  title?: string;
  message: string;
  /** Show a "Back to cart" button (unavailable items, min order). */
  toCart?: boolean;
}

type ErrorDetail = ApiErrorDetail & { menuItemId?: string; minOrderCents?: number };

const localPart = (phone?: string) => (phone ?? '').replace(/^\+252/, '');

function enabledMethods(r: Restaurant): PaymentMethod[] {
  const pm = r.paymentMethods;
  const out: PaymentMethod[] = [];
  // Wallets need a merchant number, or the server refuses them (PAYMENT_METHOD_NOT_AVAILABLE).
  if (pm.zaad.enabled && pm.zaad.merchantNumber) out.push('zaad');
  if (pm.edahab.enabled && pm.edahab.merchantNumber) out.push('edahab');
  if (pm.cash.enabled) out.push('cash');
  return out;
}

function defaultFulfillment(r: Restaurant, addresses: Address[]): FulfillmentType | null {
  const hasDefault = addresses.some((a) => a.isDefault);
  if (r.deliveryEnabled && (hasDefault || !r.pickupEnabled)) return 'delivery';
  if (r.pickupEnabled) return 'pickup';
  if (r.deliveryEnabled) return 'delivery';
  return null;
}

function addressLine(a: Pick<Address, 'landmark' | 'street'>) {
  return [a.street, a.landmark].filter(Boolean).join(', ');
}

function toOrderAddress(a: Address): NonNullable<PlaceOrderBody['deliveryAddress']> {
  return {
    label: a.label,
    city: a.city || 'Borama',
    district: a.district,
    landmark: a.landmark,
    ...(a.street ? { street: a.street } : {}),
    ...(a.notes ? { notes: a.notes } : {}),
  };
}

export default function Checkout() {
  const { user } = useAuth();
  const cart = useCart();
  const { restaurantId } = useLocalSearchParams<{ restaurantId?: string }>();
  const basket = restaurantId ? cart.baskets.find((b) => b.restaurant.id === restaurantId) : cart.baskets[0];
  const restaurantQuery = useRestaurant(basket?.restaurant.id);
  const addressesQuery = useAddresses();
  const placeOrder = usePlaceOrder();

  const restaurant = restaurantQuery.data;
  const addresses = useMemo(() => addressesQuery.data ?? [], [addressesQuery.data]);

  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(localPart(user?.phone));
  const [editingContact, setEditingContact] = useState(false);
  const [nameError, setNameError] = useState<string>();
  const [phoneError, setPhoneError] = useState<string>();
  const [fulfillmentChoice, setFulfillment] = useState<FulfillmentType | null>(null);
  const [addressId, setAddressId] = useState<string | null>(null);
  const [prevAddressIds, setPrevAddressIds] = useState<string[] | null>(null);
  const [addressError, setAddressError] = useState<string>();
  const [methodChoice, setMethod] = useState<PaymentMethod | null>(null);
  const [methodError, setMethodError] = useState<string>();
  const [showItems, setShowItems] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [pendingAttempt, setPendingAttempt] = useState<PendingOrderAttempt | null>(null);
  const [attemptStorageReady, setAttemptStorageReady] = useState(false);
  const [attemptStorageError, setAttemptStorageError] = useState(false);
  const [recoveryRetry, setRecoveryRetry] = useState(0);

  const placing = useRef(false);

  // A lost response can leave the server with a saved order. Keep its exact request and key so a
  // restarted app can safely ask the server for that same order instead of creating another one.
  useEffect(() => {
    if (!user?.id) {
      void Promise.resolve().then(() => setAttemptStorageReady(true));
      return;
    }
    let active = true;
    loadPendingOrderAttempt(user.id)
      .then((attempt) => {
        if (active) setPendingAttempt(attempt);
      })
      .catch(() => {
        if (active) {
          setAttemptStorageError(true);
          setProblem({ title: 'Checkout recovery unavailable', message: 'We could not check for an earlier order attempt. Retry the check before placing an order.' });
        }
      })
      .finally(() => {
        if (active) setAttemptStorageReady(true);
      });
    return () => {
      active = false;
    };
  }, [user?.id, recoveryRetry]);

  // Sensible defaults once the restaurant and addresses are known.
  const fulfillment = useMemo(() => {
    if (!restaurant) return fulfillmentChoice;
    if (fulfillmentChoice === 'delivery' && restaurant.deliveryEnabled) return 'delivery';
    if (fulfillmentChoice === 'pickup' && restaurant.pickupEnabled) return 'pickup';
    return defaultFulfillment(restaurant, addresses);
  }, [restaurant, addresses, fulfillmentChoice]);

  const method = useMemo(() => {
    if (!restaurant) return methodChoice;
    const methods = enabledMethods(restaurant);
    return methodChoice && methods.includes(methodChoice) ? methodChoice : (methods[0] ?? null);
  }, [restaurant, methodChoice]);

  // Select the default address first; afterwards select any address added from here.
  if (addressesQuery.data) {
    const ids = addresses.map((a) => a.id);
    const same =
      prevAddressIds !== null &&
      prevAddressIds.length === ids.length &&
      prevAddressIds.every((id, i) => id === ids[i]);
    if (!same) {
      const prevSet = prevAddressIds ? new Set(prevAddressIds) : null;
      setPrevAddressIds(ids);
      if (prevSet === null) {
        const preferred = addresses.find((a) => a.isDefault) ?? addresses[0];
        if (preferred) setAddressId((cur) => cur ?? preferred.id);
      } else {
        const added = addresses.filter((a) => !prevSet.has(a.id));
        if (added.length) {
          setAddressId(added[added.length - 1].id);
          setAddressError(undefined);
        } else if (addressId && !ids.includes(addressId)) {
          setAddressId(addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? null);
        }
      }
    }
  }

  if (cart.hydrated && !basket) {
    return (
      <Screen header={<AppHeader title="Checkout" />} contentContainerStyle={styles.center}>
        <EmptyState
          icon="bag-handle-outline"
          title="Your cart is empty"
          message="Add some dishes before checking out."
          actionLabel="Browse restaurants"
          onAction={() => router.navigate('/(customer)/(tabs)/home')}
        />
      </Screen>
    );
  }

  if (!basket || restaurantQuery.isPending) {
    return (
      <Screen header={<AppHeader title="Checkout" />}>
        <LoadingState variant="list" count={3} label="Loading checkout" />
      </Screen>
    );
  }

  if (!restaurant) {
    return (
      <Screen header={<AppHeader title="Checkout" />} contentContainerStyle={styles.center}>
        <ErrorState
          error={restaurantQuery.error}
          onRetry={() => void restaurantQuery.refetch()}
          retrying={restaurantQuery.isRefetching}
        />
      </Screen>
    );
  }

  const methods = enabledMethods(restaurant);
  const delivery = fulfillment === 'delivery';
  const deliveryFeeCents = delivery ? restaurant.deliveryFeeCents : 0;
  const totalCents = basket.subtotalCents + deliveryFeeCents;
  const belowMin = basket.subtotalCents < restaurant.minOrderCents;
  const selectedAddress = addresses.find((a) => a.id === addressId) ?? null;
  const blocked =
    !restaurant.isOpenNow || belowMin || basket.hasUnavailable || methods.length === 0 || !fulfillment;

  const validate = () => {
    let ok = true;
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 60) {
      setNameError(trimmed ? 'Name must be 2–60 characters' : 'Enter a name for the order');
      ok = false;
    } else setNameError(undefined);
    if (!normalizePhone(phone)) {
      setPhoneError('Enter a valid Somaliland phone number');
      ok = false;
    } else setPhoneError(undefined);
    if (!ok) setEditingContact(true);
    if (delivery && !selectedAddress) {
      setAddressError('Choose or add a delivery address');
      ok = false;
    } else setAddressError(undefined);
    if (!method) {
      setMethodError('Choose how you will pay');
      ok = false;
    } else setMethodError(undefined);
    return ok;
  };

  const handleError = (err: unknown, orderedFrom: string) => {
    // A retried order may belong to another restaurant than the one on this screen.
    const who = orderedFrom === restaurant.id ? restaurant.name : 'The restaurant';
    if (!(err instanceof AppError)) {
      setProblem({ title: "We couldn't confirm your order", message: 'Your attempt is saved. Retry it to check whether the restaurant received it.' });
      return;
    }
    if (isNetworkError(err) || err.status >= 500) {
      // Keep the key: if the order did reach the server, the retry returns that same order.
      setProblem({
        title: "We couldn't confirm your order",
        message: `${err.message} Retry this same order to check; it won't create a second one.`,
      });
      return;
    }
    // The server answered: this attempt is over, the next tap is a new attempt.
    if (user?.id) void clearPendingOrderAttempt(user.id).catch(() => undefined);
    setPendingAttempt(null);
    const details = (err.details ?? []) as ErrorDetail[];
    switch (err.code) {
      case 'RESTAURANT_CLOSED':
        void restaurantQuery.refetch();
        setProblem({ title: `${who} is closed right now`, message: 'Try again when the restaurant opens.' });
        break;
      case 'ITEM_UNAVAILABLE': {
        const ids = details.map((d) => d.menuItemId).filter((v): v is string => Boolean(v));
        cart.markUnavailable(ids);
        setProblem({
          title: 'Some items are no longer available',
          message: 'We marked them in your cart. Remove them and try again.',
          toCart: true,
        });
        break;
      }
      case 'MIN_ORDER_NOT_MET': {
        const min = details.find((d) => typeof d.minOrderCents === 'number')?.minOrderCents ?? restaurant.minOrderCents;
        void restaurantQuery.refetch();
        setProblem({
          title: `The minimum order is ${formatMoney(min)}`,
          message: 'Add a little more to your cart to place this order.',
          toCart: true,
        });
        break;
      }
      case 'FULFILLMENT_NOT_AVAILABLE':
        void restaurantQuery.refetch();
        setFulfillment(null);
        setProblem({
          title: `${who} doesn't offer ${fulfillment ?? 'this'} right now`,
          message: 'Choose another option and try again.',
        });
        break;
      case 'PAYMENT_METHOD_NOT_AVAILABLE':
        void restaurantQuery.refetch();
        setMethod(null);
        setProblem({
          title: 'That payment method is not available',
          message: 'Choose another way to pay and try again.',
        });
        break;
      case 'VALIDATION_ERROR': {
        let mapped = 0;
        for (const d of details) {
          const set =
            d.path === 'contact.name'
              ? setNameError
              : d.path === 'contact.phone'
                ? setPhoneError
                : d.path.startsWith('deliveryAddress')
                  ? setAddressError
                  : null;
          if (set) {
            set(d.message);
            mapped += 1;
          }
        }
        if (mapped) setEditingContact(true);
        setProblem({ message: err.message || 'Please check the details above.' });
        break;
      }
      default:
        setProblem({ message: err.message || 'Something went wrong. Please try again.' });
    }
  };

  const onPlace = async () => {
    if (placing.current || placeOrder.isPending || !attemptStorageReady || attemptStorageError) return;
    setProblem(null);
    let body: PlaceOrderBody;
    let attempt: PendingOrderAttempt;
    if (pendingAttempt) {
      // Reuse the original payload as well as the key: the order may already exist on the server.
      body = pendingAttempt.body;
      attempt = pendingAttempt;
    } else {
      if (!validate() || !fulfillment || !method || !user?.id) return;
      body = {
        restaurantId: basket.restaurant.id,
        items: basket.lines.map((l) => ({
          menuItemId: l.menuItemId,
          quantity: l.quantity,
          ...(l.specialInstructions ? { specialInstructions: l.specialInstructions } : {}),
        })),
        fulfillmentType: fulfillment,
        ...(delivery && selectedAddress ? { deliveryAddress: toOrderAddress(selectedAddress) } : {}),
        contact: { name: name.trim(), phone: normalizePhone(phone)! },
        paymentMethod: method,
        ...(basket.note.trim() ? { customerNote: basket.note.trim() } : {}),
      };
      attempt = {
        userId: user.id,
        idempotencyKey: newIdempotencyKey(),
        body,
        cartFingerprint: orderCartFingerprint(body),
        createdAt: Date.now(),
      };
      try {
        await savePendingOrderAttempt(attempt);
      } catch {
        setProblem({ title: 'Could not safely start checkout', message: 'Your device could not save the retry information. Check your storage and try again.' });
        return;
      }
      setPendingAttempt(attempt);
    }

    placing.current = true;
    try {
      const order = await placeOrder.mutateAsync({ body, idempotencyKey: attempt.idempotencyKey });
      if (user?.id) await clearPendingOrderAttempt(user.id).catch(() => undefined);
      setPendingAttempt(null);
      // A retried order may belong to another basket than the one on this screen.
      const ordered = cart.baskets.find((b) => b.restaurant.id === body.restaurantId);
      const currentFingerprint = ordered
        ? orderCartFingerprint({
            restaurantId: ordered.restaurant.id,
            items: ordered.lines.map((l) => ({ menuItemId: l.menuItemId, quantity: l.quantity, specialInstructions: l.specialInstructions || undefined })),
            fulfillmentType: 'pickup',
            contact: { name: '', phone: '' },
            paymentMethod: 'cash',
            ...(ordered.note.trim() ? { customerNote: ordered.note.trim() } : {}),
          })
        : '';
      if (currentFingerprint === attempt.cartFingerprint) cart.clearBasket(body.restaurantId);
      // Back from the confirmation goes home, not to this finished checkout.
      if (router.canDismiss()) router.dismissAll();
      router.push(`/(customer)/order/confirmation/${order.id}`);
    } catch (err) {
      handleError(err, body.restaurantId);
    } finally {
      placing.current = false;
    }
  };

  const footer = (
    <Button
      title={pendingAttempt ? 'Retry previous order safely' : `Place order · ${formatMoney(totalCents)}`}
      onPress={() => void onPlace()}
      loading={placeOrder.isPending}
      disabled={!attemptStorageReady || attemptStorageError || (!pendingAttempt && blocked)}
      testID="checkout-place"
    />
  );

  return (
    <Screen scroll header={<AppHeader title="Checkout" />} footer={footer} contentContainerStyle={styles.content}>
      <OfflineBanner error={restaurantQuery.error ?? addressesQuery.error} />
      {attemptStorageError ? (
        <Button
          title="Retry order recovery check"
          variant="outline"
          onPress={() => {
            setAttemptStorageReady(false);
            setAttemptStorageError(false);
            setRecoveryRetry((value) => value + 1);
          }}
        />
      ) : null}
      {pendingAttempt ? (
        <Banner
          tone="warning"
          title="An earlier order may already have been received"
          message="Retry the saved order details to safely confirm it. This will not create a duplicate order; your current cart will stay if it has changed."
          testID="checkout-pending-retry"
        />
      ) : null}
      {!restaurant.isOpenNow ? (
        <Banner
          tone="warning"
          title={`${restaurant.name} is closed now`}
          message="You can place this order when the restaurant opens."
          testID="checkout-closed"
        />
      ) : null}

      {/* 1. Contact */}
      <Card style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Contact</Text>
          {!editingContact ? (
            <TextLink label="Edit" onPress={() => setEditingContact(true)} accessibilityLabel="Edit contact details" />
          ) : null}
        </View>
        {editingContact ? (
          <View style={styles.fields}>
            <TextField
              label="Name"
              value={name}
              onChangeText={setName}
              error={nameError}
              autoCapitalize="words"
              autoComplete="name"
              maxLength={60}
              testID="checkout-name"
            />
            <PhoneField value={phone} onChangeText={setPhone} error={phoneError} testID="checkout-phone" />
          </View>
        ) : (
          <View>
            <Text style={styles.body}>{name}</Text>
            <Text style={styles.caption}>{normalizePhone(phone) ? formatPhone(normalizePhone(phone)!) : phone}</Text>
          </View>
        )}
      </Card>

      {/* 2. Fulfilment */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>How do you want it?</Text>
        <FulfillmentToggle
          value={fulfillment ?? 'pickup'}
          onChange={(v) => {
            setFulfillment(v);
            setProblem(null);
          }}
          pickupEnabled={restaurant.pickupEnabled}
          deliveryEnabled={restaurant.deliveryEnabled}
        />
        {!restaurant.pickupEnabled && !restaurant.deliveryEnabled ? (
          <Banner tone="error" message={`${restaurant.name} is not taking pickup or delivery orders right now.`} />
        ) : delivery ? (
          <View style={styles.fields} accessibilityRole="radiogroup" accessibilityLabel="Delivery address">
            {addressesQuery.isPending ? (
              <Skeleton height={64} radius={12} />
            ) : addressesQuery.isError && !addressesQuery.data ? (
              <ErrorState
                title="Couldn't load your addresses"
                error={addressesQuery.error}
                onRetry={() => void addressesQuery.refetch()}
              />
            ) : (
              addresses.map((a) => (
                <RadioCard
                  key={a.id}
                  title={`${a.label} · ${a.district}`}
                  description={addressLine(a)}
                  selected={a.id === addressId}
                  onPress={() => {
                    setAddressId(a.id);
                    setAddressError(undefined);
                  }}
                  icon="location-outline"
                  testID={`checkout-address-${a.id}`}
                />
              ))
            )}
            {addressError ? <Text style={styles.error}>{addressError}</Text> : null}
            {addresses.length < MAX_ADDRESSES ? (
              <TextLink
                label="Add new address"
                leftIcon="add"
                onPress={() => router.push({ pathname: '/(customer)/profile/address-form', params: { from: 'checkout' } })}
                style={styles.link}
                testID="checkout-add-address"
              />
            ) : (
              <Text style={styles.caption}>You have {MAX_ADDRESSES} saved addresses. Edit one in Profile to change it.</Text>
            )}
            <Banner
              tone="neutral"
              icon="bicycle-outline"
              message={`${restaurant.deliveryAreaNote ? `Delivers to: ${restaurant.deliveryAreaNote.replace(/[.\s]+$/, '')}. ` : ''}Delivery fee ${formatMoney(
                restaurant.deliveryFeeCents,
              )}. The restaurant arranges delivery.`}
            />
          </View>
        ) : (
          <View style={styles.pickup}>
            <Text style={styles.body}>Pick up at {restaurant.name}</Text>
            <Text style={styles.caption}>
              {[restaurant.address.street, restaurant.address.landmark, restaurant.address.district]
                .filter(Boolean)
                .join(', ')}
            </Text>
          </View>
        )}
      </Card>

      {/* 3. Payment */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Payment</Text>
        {methods.length === 0 ? (
          <Banner tone="error" message={`${restaurant.name} has no payment method available right now.`} />
        ) : (
          <View style={styles.fields} accessibilityRole="radiogroup" accessibilityLabel="Payment method">
            {methods.map((m) => (
              <PaymentMethodOption
                key={m}
                method={m}
                selected={method === m}
                fulfillment={fulfillment ?? 'pickup'}
                onPress={() => {
                  setMethod(m);
                  setMethodError(undefined);
                }}
                testID={`checkout-method-${m}`}
              />
            ))}
            {methodError ? <Text style={styles.error}>{methodError}</Text> : null}
          </View>
        )}
      </Card>

      {/* 4. Summary */}
      <Card style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Order summary</Text>
          <TextLink
            label={showItems ? 'Hide items' : `Show ${pluralize(basket.itemCount, 'item')}`}
            onPress={() => setShowItems((v) => !v)}
          />
        </View>
        {showItems
          ? basket.lines.map((l) => (
              <View key={l.key} style={styles.row}>
                <Text style={[styles.caption, styles.flex]} numberOfLines={2}>
                  {l.quantity}× {l.name}
                  {l.specialInstructions ? ` (${l.specialInstructions})` : ''}
                </Text>
                <PriceText cents={l.unitPriceCents * l.quantity} size="sm" />
              </View>
            ))
          : null}
        <View style={styles.row}>
          <Text style={styles.label}>Subtotal</Text>
          <PriceText cents={basket.subtotalCents} />
        </View>
        {delivery ? (
          <View style={styles.row}>
            <Text style={styles.label}>Delivery fee</Text>
            <PriceText cents={deliveryFeeCents} />
          </View>
        ) : null}
        <Divider spacing={spacing.xxs} />
        <View style={styles.row}>
          <Text style={styles.total}>Total</Text>
          <PriceText cents={totalCents} size="lg" />
        </View>
        {restaurant.minOrderCents > 0 ? (
          <Text style={[styles.caption, belowMin && styles.error]}>
            Minimum order {formatMoney(restaurant.minOrderCents)} (before delivery fee)
            {belowMin ? ` — add ${formatMoney(restaurant.minOrderCents - basket.subtotalCents)} more.` : '.'}
          </Text>
        ) : null}
        <Text style={styles.muted}>The restaurant confirms prices when you place the order.</Text>
      </Card>

      {basket.hasUnavailable && !problem ? (
        <Banner tone="error" title="Some items are no longer available" message="Remove them from your cart to continue." />
      ) : null}
      {problem ? (
        <View style={styles.fields}>
          <Banner tone="error" title={problem.title} message={problem.message} testID="checkout-error" />
          {problem.toCart ? (
            <Button title="Back to cart" variant="outline" onPress={() => router.navigate('/(customer)/cart')} testID="checkout-to-cart" />
          ) : null}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { justifyContent: 'center' },
  content: { gap: spacing.md },
  card: { gap: spacing.sm },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  cardTitle: { ...typography.h3, color: colors.charcoal },
  fields: { gap: spacing.sm },
  body: { ...typography.bodyMedium, color: colors.charcoal },
  caption: { ...typography.caption, color: colors.textSecondary },
  muted: { ...typography.caption, color: colors.textSecondary },
  error: { ...typography.caption, color: colors.errorText },
  link: { alignSelf: 'flex-start' },
  pickup: { gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  flex: { flex: 1 },
  label: { ...typography.body, color: colors.textSecondary },
  total: { ...typography.h3, fontFamily: fonts.semibold, color: colors.charcoal },
});
