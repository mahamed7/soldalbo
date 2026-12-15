/**
 * SoDalbo UI kit (S1-01). Import from here: `import { Button, TextField } from '../src/components/ui';`
 * Every component documents its props in a table at the top of its file.
 * Live examples of every variant and state: app/dev/components.tsx (dev builds only).
 */

// Forms
export { Button, type ButtonProps, type ButtonSize, type ButtonVariant } from './Button';
export { TextField, type TextFieldProps } from './TextField';
export { PasswordField, type PasswordFieldProps } from './PasswordField';
export { PhoneField, PHONE_PREFIX, type PhoneFieldProps } from './PhoneField';
export { TextArea, type TextAreaProps } from './TextArea';
export { SearchBar, type SearchBarProps } from './SearchBar';
export { CodeInput, type CodeInputProps } from './CodeInput';
export { PasswordStrengthHint, type PasswordStrengthHintProps } from './PasswordStrengthHint';
export { TextLink, type TextLinkProps } from './TextLink';
export { IconButton, type IconButtonProps } from './IconButton';

// Containers
export { Card, type CardProps, type CardVariant } from './Card';
export { Screen, type ScreenProps } from './Screen';
export { AppHeader, goBackOrHome, type AppHeaderProps, type HeaderAction } from './AppHeader';
export { SectionHeader, type SectionHeaderProps } from './SectionHeader';

// Badges & controls
export { Badge, type BadgeProps } from './Badge';
export { Chip, type ChipProps } from './Chip';
export { StatusBadge, type StatusBadgeProps } from './StatusBadge';
export { PaymentBadge, type PaymentBadgeProps } from './PaymentBadge';
export { MethodBadge, type MethodBadgeProps } from './MethodBadge';
export { QuantityStepper, type QuantityStepperProps } from './QuantityStepper';
export { SegmentedControl, type SegmentOption, type SegmentedControlProps } from './SegmentedControl';
export { RadioCard, type RadioCardProps } from './RadioCard';
export { Toggle, type ToggleProps } from './Toggle';
export { SwitchRow, type SwitchRowProps } from './SwitchRow';

// States & feedback
export { EmptyState, type EmptyStateProps } from './EmptyState';
export { ErrorState, type ErrorStateProps } from './ErrorState';
export {
  LoadingState,
  Skeleton,
  SkeletonGroup,
  type LoadingStateProps,
  type SkeletonProps,
} from './LoadingState';
export { ConfirmDialog, type ConfirmDialogProps } from './ConfirmDialog';
export { Toast, type ToastAction, type ToastProps, type ToastVariant } from './Toast';
export { ToastProvider, useToast, type ToastApi, type ToastOptions } from './ToastProvider';
export { Banner, type BannerProps, type BannerTone } from './Banner';

// Small pieces
export { Avatar, initialsOf, type AvatarProps } from './Avatar';
export { PhotoPlaceholder, placeholderLook } from './PhotoPlaceholder';
export { PriceText, type PriceTextProps } from './PriceText';
export { Divider, type DividerProps } from './Divider';
export { ListItem, type ListItemProps } from './ListItem';
export { Logo, APP_NAME, type LogoProps } from './Logo';

// Helpers
export { hitSlopFor, type IconName } from './types';
export {
  applyServerError,
  GENERIC_ERROR,
  identifierSchema,
  isValidEmail,
  looksLikeEmail,
  normalizeIdentifier,
  PASSWORD_RULES,
  passwordSchema,
  phoneSchema,
  type ServerErrorOptions,
} from './form';
