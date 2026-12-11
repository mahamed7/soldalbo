// Dev-only gallery of every UI kit component, variant and state (S1-01).
// Open it in a dev build with the deep link sodalbo:///dev/components (Expo Go: exp://<LAN-IP>:8081/--/dev/components).
// Production builds redirect to "/".
import { useState, type ReactNode } from 'react';
import { Redirect, router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  AppHeader,
  Avatar,
  Badge,
  Banner,
  Button,
  Card,
  Chip,
  CodeInput,
  ConfirmDialog,
  Divider,
  EmptyState,
  ErrorState,
  IconButton,
  ListItem,
  LoadingState,
  Logo,
  MethodBadge,
  PasswordField,
  PasswordStrengthHint,
  PaymentBadge,
  PhoneField,
  PriceText,
  QuantityStepper,
  RadioCard,
  Screen,
  SearchBar,
  SectionHeader,
  SegmentedControl,
  Skeleton,
  SkeletonGroup,
  StatusBadge,
  SwitchRow,
  TextArea,
  TextField,
  TextLink,
  Toast,
  useToast,
  type ButtonVariant,
} from '../../src/components/ui';
import { ORDER_STATUS, type OrderStatus } from '../../src/constants/orderStatus';
import { PAYMENT_METHODS, PAYMENT_STATUS, type PaymentMethod } from '../../src/constants/payment';
import { colors, layout, radius, spacing, typography } from '../../src/theme';

export default function ComponentGalleryRoute() {
  if (!__DEV__) return <Redirect href="/" />;
  return <ComponentGallery />;
}

const BUTTON_VARIANTS: ButtonVariant[] = ['primary', 'secondary', 'outline', 'ghost', 'danger'];
const CUISINES = ['All', 'Somali', 'Grill', 'Breakfast', 'Cafe'];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

function Label({ children }: { children: string }) {
  return <Text style={styles.label}>{children}</Text>;
}

function ComponentGallery() {
  const toast = useToast();
  const [search, setSearch] = useState('bariis');
  const [text, setText] = useState('Amina Yusuf');
  const [password, setPassword] = useState('sodalbo2026');
  const [phone, setPhone] = useState('63 400 0001');
  const [note, setNote] = useState('Extra banana, please');
  const [code, setCode] = useState('482156');
  const [badEmail, setBadEmail] = useState('amina@');
  const [badPhone, setBadPhone] = useState('12');
  const [errorCode, setErrorCode] = useState('123456');
  const [cuisine, setCuisine] = useState('All');
  const [qty, setQty] = useState(2);
  const [cartQty, setCartQty] = useState(1);
  const [maxQty, setMaxQty] = useState(50);
  const [orderChip, setOrderChip] = useState<'pending' | 'accepted' | null>('pending');
  const [openNow, setOpenNow] = useState(false);
  const [fulfillment, setFulfillment] = useState<'pickup' | 'delivery'>('delivery');
  const [limitedFulfillment, setLimitedFulfillment] = useState<'pickup' | 'delivery'>('pickup');
  const [method, setMethod] = useState<PaymentMethod>('zaad');
  const [accepting, setAccepting] = useState(true);
  const [dialog, setDialog] = useState<'none' | 'primary' | 'danger'>('none');
  const [dialogBusy, setDialogBusy] = useState(false);
  const [reason, setReason] = useState('');

  const confirmDialog = () => {
    setDialogBusy(true);
    setTimeout(() => {
      setDialogBusy(false);
      setDialog('none');
      toast.success('Dialog action completed (demo)');
    }, 1200);
  };

  return (
    <Screen scroll header={<AppHeader title="Component gallery" />} statusBarStyle="dark">
      <Section title="Logo">
        <Logo />
        <View style={styles.dark}>
          <Logo onDark />
          <Logo variant="mark" size={56} />
        </View>
      </Section>

      <Section title="Button">
        {BUTTON_VARIANTS.map((variant) => (
          <View key={variant} style={styles.stack}>
            <Label>{variant}</Label>
            <Button title={`${variant} (lg)`} variant={variant} onPress={() => toast.show(`${variant} pressed`)} />
            <View style={styles.row}>
              <Button title="md" size="md" variant={variant} onPress={() => toast.show(`${variant} medium button example`)} />
              <Button title="sm" size="sm" variant={variant} onPress={() => toast.show(`${variant} small button example`)} />
              <Button title="Disabled" size="md" variant={variant} disabled onPress={() => {}} />
              <Button title="Loading" size="md" variant={variant} loading onPress={() => {}} />
            </View>
          </View>
        ))}
        <Label>with icon</Label>
        <Button title="Call action example" leftIcon="call-outline" variant="outline" onPress={() => toast.show('Call action example')} />
        <Label>inverse (dark backgrounds)</Label>
        <View style={styles.dark}>
          <Button title="Create account" variant="outline" inverse onPress={() => router.push('/register')} />
          <Button title="Back to customer app" variant="ghost" inverse leftIcon="arrow-back" onPress={() => router.replace('/welcome')} />
        </View>
      </Section>

      <Section title="Links & icon buttons">
        <View style={styles.row}>
          <TextLink label="Forgot password?" onPress={() => router.push('/forgot-password')} />
          <TextLink label="Muted link" muted onPress={() => toast.show('Muted link example')} />
          <TextLink label="Disabled" disabled onPress={() => {}} />
        </View>
        <View style={styles.row}>
          <IconButton icon="refresh-outline" accessibilityLabel="Refresh example" onPress={() => toast.show('Refresh action example')} />
          <IconButton icon="call-outline" accessibilityLabel="Call example" color={colors.success} background={colors.successSoft} onPress={() => toast.show('Call action example')} />
          <IconButton icon="copy-outline" accessibilityLabel="Copy example" background={colors.background} onPress={() => toast.show('Copy action example')} />
          <IconButton icon="trash-outline" accessibilityLabel="Delete" color={colors.error} disabled onPress={() => {}} />
        </View>
      </Section>

      <Section title="Text fields">
        <TextField label="Full name" value={text} onChangeText={setText} helperText="As it should appear on your orders" />
        <TextField label="Empty with placeholder" placeholder="e.g. Sheikh Osman" />
        <TextField label="With error" value={badEmail} onChangeText={setBadEmail} error="Enter a valid email" />
        <TextField label="Disabled" value="Barwaaqo Kitchen" disabled />
        <PasswordField value={password} onChangeText={setPassword} />
        <PasswordStrengthHint password={password} />
        <PhoneField value={phone} onChangeText={setPhone} />
        <PhoneField label="Phone (error)" value={badPhone} onChangeText={setBadPhone} error="Enter a valid Somaliland phone number" />
        <TextArea label="Special instructions (optional)" value={note} onChangeText={setNote} maxLength={200} placeholder="e.g. No onions" />
        <CodeInput label="6-digit code" value={code} onChangeText={setCode} />
        <CodeInput label="Code (error)" value={errorCode} onChangeText={setErrorCode} error="The code is wrong or has expired" />
      </Section>

      <Section title="Search bar">
        <SearchBar value={search} onChangeText={setSearch} />
        <SearchBar onPress={() => router.push('/(customer)/(tabs)/explore')} />
      </Section>

      <Section title="Cards & section header">
        <SectionHeader title="Featured restaurants" onAction={() => router.push('/(customer)/(tabs)/explore')} />
        <SectionHeader title="No action" />
        <Card><Text style={styles.body}>Elevated card</Text></Card>
        <Card variant="outlined"><Text style={styles.body}>Outlined card</Text></Card>
        <Card variant="flat"><Text style={styles.body}>Flat card</Text></Card>
        <Card selected><Text style={styles.body}>Selected card</Text></Card>
        <Card highlight="warning"><Text style={styles.body}>Highlighted (pending order)</Text></Card>
        <Card onPress={() => toast.show('Card pressed')} accessibilityLabel="Pressable card">
          <Text style={styles.body}>Pressable card</Text>
        </Card>
      </Section>

      <Section title="Badges">
        <Label>StatusBadge</Label>
        <View style={styles.wrap}>
          {Object.values(ORDER_STATUS).map((s: OrderStatus) => (
            <StatusBadge key={s} status={s} />
          ))}
          <StatusBadge status="pending" label="Waiting for restaurant" />
        </View>
        <Label>PaymentBadge</Label>
        <View style={styles.wrap}>
          {Object.values(PAYMENT_STATUS).map((s) => (
            <PaymentBadge key={s} status={s} />
          ))}
          <PaymentBadge status="pending" method="cash" />
        </View>
        <Label>MethodBadge</Label>
        <View style={styles.wrap}>
          {Object.values(PAYMENT_METHODS).map((m) => (
            <MethodBadge key={m} method={m} />
          ))}
        </View>
        <Label>Badge</Label>
        <View style={styles.wrap}>
          <Badge label="Open" color="success" soft="successSoft" />
          <Badge label="Closed" color="error" soft="errorSoft" />
          <Badge label="Default" color="primaryText" soft="primarySoft" dot={false} />
          <Badge label="-20 %" color="white" soft="primary" dot={false} />
        </View>
      </Section>

      <Section title="Chips">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {CUISINES.map((c) => (
            <Chip key={c} label={c} selected={cuisine === c} onPress={() => setCuisine(c)} />
          ))}
        </ScrollView>
        <View style={styles.wrap}>
          <Chip label="Pending" count={2} selected={orderChip === 'pending'} onPress={() => setOrderChip('pending')} />
          <Chip label="Accepted" count={1} selected={orderChip === 'accepted'} onPress={() => setOrderChip('accepted')} />
          <Chip label="Open now" icon="time-outline" selected={openNow} onPress={() => setOpenNow((value) => !value)} />
          <Chip label="Disabled" disabled onPress={() => {}} />
        </View>
      </Section>

      <Section title="Quantity stepper">
        <Label>{`default (min 1, max 50) — value ${qty}`}</Label>
        <QuantityStepper value={qty} onChange={setQty} itemName="Bariis iskukaris" />
        <Label>cart row (trash at 1)</Label>
        <QuantityStepper
          value={cartQty}
          onChange={setCartQty}
          onRemove={() => toast.show('Item removed', { action: { label: 'Undo', onPress: () => setCartQty(1) } })}
          testID="cart-stepper"
        />
        <Label>at max / disabled</Label>
        <View style={styles.row}>
          <QuantityStepper value={maxQty} onChange={setMaxQty} testID="max-stepper" />
          <QuantityStepper value={3} onChange={() => {}} disabled testID="disabled-stepper" />
        </View>
      </Section>

      <Section title="Segmented control">
        <SegmentedControl
          accessibilityLabel="How do you want it?"
          value={fulfillment}
          onChange={setFulfillment}
          options={[
            { value: 'pickup', label: 'Pickup', icon: 'storefront-outline' },
            { value: 'delivery', label: 'Delivery', icon: 'bicycle-outline' },
          ]}
        />
        <SegmentedControl
          value={limitedFulfillment}
          onChange={setLimitedFulfillment}
          options={[
            { value: 'pickup', label: 'Pickup', icon: 'storefront-outline' },
            { value: 'delivery', label: 'Delivery', icon: 'bicycle-outline', disabled: true, hint: 'Not offered' },
          ]}
          testID="segment-disabled"
        />
      </Section>

      <Section title="Radio cards">
        <View accessibilityRole="radiogroup" style={styles.stack}>
          <RadioCard
            title="ZAAD"
            description="You'll pay the restaurant's ZAAD merchant number after placing the order"
            icon="phone-portrait-outline"
            selected={method === 'zaad'}
            onPress={() => setMethod('zaad')}
          />
          <RadioCard
            title="eDahab"
            description="You'll pay the restaurant's eDahab merchant number after placing the order"
            icon="phone-portrait-outline"
            selected={method === 'edahab'}
            onPress={() => setMethod('edahab')}
          />
          <RadioCard
            title="Cash"
            description="Pay when you collect or receive your order"
            icon="cash-outline"
            selected={method === 'cash'}
            onPress={() => setMethod('cash')}
          />
          <RadioCard title="Disabled option" description="Not offered by this restaurant" selected={false} disabled onPress={() => {}} />
        </View>
      </Section>

      <Section title="Switch rows & list items">
        <SwitchRow title="Accepting orders" subtitle="Customers can place new orders" icon="storefront-outline" value={accepting} onValueChange={setAccepting} />
        <SwitchRow title="Disabled switch" value={false} onValueChange={() => {}} disabled />
        <Divider />
        <ListItem title="Edit profile" icon="person-outline" onPress={() => toast.show('Edit profile example')} />
        <ListItem title="Saved addresses" subtitle="Home · Sheikh Osman" icon="location-outline" onPress={() => toast.show('Saved addresses example')} />
        <ListItem title="Payments" icon="wallet-outline" right={<Badge label="2" color="white" soft="error" dot={false} />} onPress={() => toast.show('Payments example')} />
        <ListItem title="Static row" subtitle="No onPress, no chevron" />
        <ListItem title="Log out" icon="log-out-outline" destructive onPress={() => setDialog('danger')} />
      </Section>

      <Section title="Avatar, price, divider">
        <View style={styles.row}>
          <Avatar name="Amina Yusuf" />
          <Avatar name="Barwaaqo Kitchen" size={56} />
          <Avatar name="Hassan" tone="primary" />
          <Avatar name="Mohamed Ali" tone="neutral" size={32} />
          <Avatar name="Broken image" imageUrl="https://invalid.example/none.png" />
        </View>
        <View style={styles.row}>
          <PriceText cents={1000} />
          <PriceText cents={300} compareAtCents={350} />
          <PriceText cents={150} size="sm" />
          <PriceText cents={1250} size="lg" />
        </View>
        <View style={[styles.row, styles.dividerRow]}>
          <Text style={styles.body}>Left</Text>
          <Divider vertical spacing={spacing.sm} />
          <Text style={styles.body}>Right</Text>
        </View>
        <Divider spacing={spacing.xs} />
      </Section>

      <Section title="Banners">
        <Banner tone="info" message="Barwaaqo Kitchen delivers to Sheikh Osman, Central Borama and Qoorgaab." />
        <Banner tone="warning" title="Check before confirming" message="Check your ZAAD/eDahab merchant account for this reference before confirming." />
        <Banner tone="error" message="Phone/email or password is incorrect" />
        <Banner tone="success" message="Payment confirmed" />
        <Banner tone="neutral" message="Delivery fee is calculated at checkout" />
        <Banner tone="dark" message="You're offline" />
      </Section>

      <Section title="Toast">
        <Toast message="Item added to cart" />
        <Toast message="Password reset. Log in with your new password." variant="success" />
        <Toast message="Could not save. Try again." variant="error" />
        <Toast message="Item removed" action={{ label: 'Undo', onPress: () => toast.show('Undo action example') }} />
        <View style={styles.row}>
          <Button title="Show" size="sm" variant="outline" onPress={() => toast.show('Item added to cart')} />
          <Button title="Success" size="sm" variant="outline" onPress={() => toast.success('Saved')} />
          <Button title="Error" size="sm" variant="outline" onPress={() => toast.error('Could not save')} />
        </View>
      </Section>

      <Section title="Confirm dialog">
        <View style={styles.row}>
          <Button title="Primary" size="md" variant="outline" onPress={() => setDialog('primary')} />
          <Button title="Danger + reason" size="md" variant="outline" onPress={() => setDialog('danger')} />
        </View>
        <ConfirmDialog
          visible={dialog === 'primary'}
          title="Confirm this example action?"
          message="This development preview demonstrates the dialog layout. It does not confirm a real payment."
          confirmLabel="Confirm example"
          loading={dialogBusy}
          onConfirm={confirmDialog}
          onCancel={() => setDialog('none')}
        />
        <ConfirmDialog
          visible={dialog === 'danger'}
          title="Confirm this danger example?"
          message="This development preview demonstrates a reason field and danger action."
          confirmLabel="Confirm example"
          tone="danger"
          loading={dialogBusy}
          confirmDisabled={reason.trim().length < 3}
          onConfirm={confirmDialog}
          onCancel={() => setDialog('none')}
        >
          <TextArea label="Reason" value={reason} onChangeText={setReason} maxLength={200} placeholder="e.g. Out of bariis today" />
        </ConfirmDialog>
      </Section>

      <Section title="Empty, error, loading">
        <Card><EmptyState title="Your cart is empty" message="Add a meal from a restaurant to get started." icon="cart-outline" actionLabel="Browse restaurants" onAction={() => router.push('/(customer)/(tabs)/explore')} /></Card>
        <Card><ErrorState onRetry={() => toast.show('Retrying…')} /></Card>
        <Card><ErrorState error={{ code: 'NETWORK_ERROR' }} message="No connection. Check your internet and try again." onRetry={() => toast.show('Retry action example')} retrying /></Card>
        <Label>LoadingState list</Label>
        <LoadingState variant="list" count={2} />
        <Label>LoadingState card</Label>
        <LoadingState variant="card" count={1} />
        <Label>LoadingState detail</Label>
        <LoadingState variant="detail" />
        <Label>Custom skeleton</Label>
        <SkeletonGroup style={styles.row}>
          <Skeleton width={40} height={40} radius={20} />
          <Skeleton width={160} height={16} />
        </SkeletonGroup>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm, marginBottom: layout.sectionGap },
  sectionTitle: { ...typography.h2, color: colors.charcoal },
  label: { ...typography.label, color: colors.textSecondary, marginTop: spacing.xxs },
  body: { ...typography.body, color: colors.charcoal },
  stack: { gap: spacing.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xs },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chips: { gap: spacing.xs },
  dark: { backgroundColor: colors.charcoal, padding: spacing.md, borderRadius: radius.lg, gap: spacing.sm },
  dividerRow: { alignItems: 'stretch' },
});
