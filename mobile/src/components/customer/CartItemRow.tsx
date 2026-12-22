/**
 * CartItemRow — cart line (UI_UX_GUIDE §5 / C9): 64 image, name, instructions (italic caption),
 * line price, and a QuantityStepper whose `–` turns into a trash button at 1. Lines the server
 * marked unavailable show a warning and only a remove button.
 *
 * | Prop             | Type                  | Default | Notes |
 * |------------------|-----------------------|---------|-------|
 * | line             | CartLine              | —       | |
 * | onChangeQuantity | (qty: number) => void | —       | 1–50. |
 * | onRemove         | () => void            | —       | The screen shows an "Undo" toast. |
 * | onSelect         | (on: boolean) => void | —       | Shows a tick box: order this line now or keep it for later. |
 * | testID           | string                | —       | |
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../../theme';
import type { CartLine } from '../../store/CartContext';
import { MAX_LINE_QUANTITY } from '../../store/CartContext';
import { Badge, IconButton, PriceText, QuantityStepper } from '../ui';
import { RemoteImage } from './RemoteImage';

export interface CartItemRowProps {
  line: CartLine;
  onChangeQuantity: (quantity: number) => void;
  onRemove: () => void;
  onSelect?: (selected: boolean) => void;
  testID?: string;
}

export function CartItemRow({ line, onChangeQuantity, onRemove, onSelect, testID }: CartItemRowProps) {
  const selected = !line.skipped;
  return (
    <View style={styles.row} testID={testID}>
      {onSelect ? (
        <Pressable
          onPress={() => onSelect(!selected)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: selected }}
          accessibilityLabel={`Order ${line.name} now`}
          style={styles.check}
          testID={testID ? `${testID}-select` : undefined}
        >
          <Ionicons
            name={selected ? 'checkbox' : 'square-outline'}
            size={24}
            color={selected ? colors.primary : colors.textSecondary}
          />
        </Pressable>
      ) : null}
      <RemoteImage
        uri={line.imageUrl}
        label={line.name}
        iconSize={22}
        style={[styles.image, (line.unavailable || !selected) && styles.faded]}
      />
      <View style={styles.body}>
        <Text style={[styles.name, line.unavailable && styles.struck]} numberOfLines={2}>
          {line.name}
        </Text>
        {line.specialInstructions ? (
          <Text style={styles.instructions} numberOfLines={2}>
            {line.specialInstructions}
          </Text>
        ) : null}
        {/* Price and stepper share a row under the name so the name keeps its width on 320 dp screens. */}
        <View style={styles.bottom}>
          {line.unavailable ? (
            <>
              <Badge label="No longer available" color="errorText" soft="errorSoft" icon="alert-circle-outline" />
              <IconButton
                icon="trash-outline"
                color={colors.error}
                onPress={onRemove}
                accessibilityLabel={`Remove ${line.name}`}
                testID={testID ? `${testID}-remove` : undefined}
              />
            </>
          ) : (
            <>
              <PriceText cents={line.unitPriceCents * line.quantity} size="md" />
              <QuantityStepper
                value={line.quantity}
                onChange={onChangeQuantity}
                onRemove={onRemove}
                max={MAX_LINE_QUANTITY}
                itemName={line.name}
                testID={testID ? `${testID}-stepper` : undefined}
              />
            </>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, paddingVertical: spacing.sm },
  check: { width: 40, height: 64, marginLeft: -spacing.xs, alignItems: 'center', justifyContent: 'center' },
  image: { width: 64, height: 64, borderRadius: radius.md },
  faded: { opacity: 0.5 },
  body: { flex: 1, gap: 2 },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xxs,
  },
  name: { ...typography.bodyMedium, color: colors.charcoal },
  struck: { color: colors.textSecondary, textDecorationLine: 'line-through' },
  instructions: { ...typography.caption, fontStyle: 'italic', color: colors.textSecondary },
});
