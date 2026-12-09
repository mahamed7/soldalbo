/**
 * Customer portal components (S1-05). Import from here:
 * `import { RestaurantCard, FoodRow } from '../../src/components/customer';`
 * Each component documents its props in a table at the top of its file.
 */
export { RemoteImage, type RemoteImageProps } from './RemoteImage';
export {
  RestaurantCard,
  RestaurantMeta,
  OpenBadge,
  cuisineLine,
  ratingText,
  type RestaurantCardProps,
} from './RestaurantCard';
export { RestaurantCardCompact, type RestaurantCardCompactProps } from './RestaurantCardCompact';
export { FoodCard, discountLabel, type FoodCardProps } from './FoodCard';
export { FoodRow, type FoodRowProps } from './FoodRow';
export { CategoryPill, type CategoryPillProps } from './CategoryPill';
export { OfferBanner, type OfferBannerProps } from './OfferBanner';
export { CartItemRow, type CartItemRowProps } from './CartItemRow';
export { OrderCard, type OrderCardProps } from './OrderCard';
export { OrderStatusBadge } from './OrderStatusBadge';
export { OrderTimeline, buildTimeline, type TimelineStep } from './OrderTimeline';
export { PaymentMethodOption, paymentMethodHelp, type PaymentMethodOptionProps } from './PaymentMethodOption';
export { FulfillmentToggle, type FulfillmentToggleProps } from './FulfillmentToggle';
export { ViewCartBar, VIEW_CART_BAR_HEIGHT } from './ViewCartBar';
export { RatingStars, type RatingStarsProps } from './RatingStars';
export { OfflineBanner } from './OfflineBanner';
export { PaymentPanel } from './PaymentPanel';
export { BORAMA_DISTRICTS, ADDRESS_LABELS } from './districts';
export * from './display';
