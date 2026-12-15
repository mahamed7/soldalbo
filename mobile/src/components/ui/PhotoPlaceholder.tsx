/**
 * PhotoPlaceholder — shown where a dish or restaurant has no photo yet. The icon and tint follow
 * what the dish is (rice, pasta, tea, juice…), so a menu without photos is still easy to scan.
 *
 * | Prop     | Type   | Default | Notes |
 * |----------|--------|---------|-------|
 * | label    | string | ''      | Dish name, or a restaurant's cuisines and name. Picks the icon and tint. |
 * | iconSize | number | 32      | |
 * | testID   | string | —       | |
 *
 * It fills its parent: the parent sets the size and the rounded corners.
 */
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../theme';

type FoodIcon = ComponentProps<typeof MaterialCommunityIcons>['name'];

const WARM = { bg: colors.primarySoft, fg: colors.primaryText };
const GOLD = { bg: colors.warningSoft, fg: colors.warningText };
const FRESH = { bg: colors.successSoft, fg: colors.successText };
const SWEET = { bg: colors.violetSoft, fg: colors.violetText };
const COOL = { bg: colors.infoSoft, fg: colors.infoText };

// First match wins, so the more specific words come first.
const LOOKS: [RegExp, FoodIcon, { bg: string; fg: string }][] = [
  [/ice cream|halwo|dessert|cake|cookie|doughnut/i, 'ice-cream', SWEET],
  [/milkshake|smoothie|juice|cocktail|soda/i, 'cup', FRESH],
  [/water/i, 'cup-water', COOL],
  [/shaah|tea\b/i, 'tea', GOLD],
  [/coffee|latte|cappuccino|espresso|macchiato|caf[eé]/i, 'coffee', GOLD],
  [/salad|fruit/i, 'food-apple', FRESH],
  [/burger|sandwich|wrap|shawarma/i, 'hamburger', WARM],
  [/fries|onion ring/i, 'french-fries', GOLD],
  [/pizza/i, 'pizza', WARM],
  [/pasta|baasto|spaghetti|noodle/i, 'noodles', GOLD],
  [/rice|bariis|federation/i, 'rice', WARM],
  [/soup|maraq|stew/i, 'pot-steam', WARM],
  [/fish|tuna|kalluun/i, 'fish', COOL],
  [/egg|omelette|breakfast/i, 'egg-fried', GOLD],
  [/canjeero|sabaayad|muufo|bread|sambuusa|malawax|pancake/i, 'bread-slice', GOLD],
  [/grill|chicken|digaag|hilib|beef|goat|camel|meat|suqaar|kebab|steak/i, 'food-drumstick', WARM],
  [/fast.?food/i, 'hamburger', WARM],
];

export function placeholderLook(label = ''): { icon: FoodIcon; bg: string; fg: string } {
  const match = LOOKS.find(([words]) => words.test(label));
  return match ? { icon: match[1], ...match[2] } : { icon: 'silverware-fork-knife', ...WARM };
}

export function PhotoPlaceholder({
  label,
  iconSize = 32,
  testID,
}: {
  label?: string;
  iconSize?: number;
  testID?: string;
}) {
  const look = placeholderLook(label);
  const disc = Math.round(iconSize * 1.9);
  return (
    <View style={[styles.fill, { backgroundColor: look.bg }]} testID={testID} pointerEvents="none">
      <View style={[styles.disc, { width: disc, height: disc, borderRadius: disc / 2 }]}>
        <MaterialCommunityIcons name={look.icon} size={iconSize} color={look.fg} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  disc: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.7)' },
});
