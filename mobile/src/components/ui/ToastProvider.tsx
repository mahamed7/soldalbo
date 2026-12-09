/**
 * ToastProvider + useToast() — one toast at a time at the bottom of the screen, hidden after 3 s
 * (5 s when it has an action). Already mounted in app/_layout.tsx.
 *
 * ```tsx
 * const toast = useToast();
 * toast.success('Password reset. Log in with your new password.');
 * toast.error('Could not save. Try again.');
 * toast.show('Item removed', { action: { label: 'Undo', onPress: undo } });
 * toast.show({ message: 'Saved', bottomOffset: 88 }); // lift above a tab bar / sticky footer
 * ```
 *
 * ToastApi
 * | Method  | Signature                                              | Notes |
 * |---------|--------------------------------------------------------|-------|
 * | show    | (message: string \| ToastOptions, options?: Partial<ToastOptions>) => void | Replaces any visible toast. |
 * | success | (message: string, options?: Partial<ToastOptions>) => void | Green check icon. |
 * | error   | (message: string, options?: Partial<ToastOptions>) => void | Red alert icon. |
 * | hide    | () => void                                             | |
 *
 * ToastOptions: { message, variant?, duration? (ms), action?: { label, onPress }, bottomOffset? (dp above the safe area, default 24) }
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { layout, spacing } from '../../theme';
import { Toast, type ToastAction, type ToastVariant } from './Toast';

export interface ToastOptions {
  message: string;
  variant?: ToastVariant;
  duration?: number;
  action?: ToastAction;
  bottomOffset?: number;
}

export interface ToastApi {
  show: (message: string | ToastOptions, options?: Partial<ToastOptions>) => void;
  success: (message: string, options?: Partial<ToastOptions>) => void;
  error: (message: string, options?: Partial<ToastOptions>) => void;
  hide: () => void;
}

const DEFAULT_DURATION = 3000;
const ACTION_DURATION = 5000;

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<(ToastOptions & { id: number }) | null>(null);
  const [anim] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextId = useRef(1);

  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  const hide = useCallback(() => {
    clearTimer();
    // `finished` is false when a new toast interrupted the fade-out: keep that one.
    Animated.timing(anim, { toValue: 0, duration: 150, useNativeDriver: true }).start(({ finished }) => {
      if (finished) setToast(null);
    });
  }, [anim]);

  const show = useCallback<ToastApi['show']>(
    (input, options) => {
      const opts: ToastOptions =
        typeof input === 'string' ? { ...options, message: input } : { ...input, ...options };
      clearTimer();
      setToast({ ...opts, id: nextId.current++ });
      anim.setValue(0);
      Animated.timing(anim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
      AccessibilityInfo.announceForAccessibility(opts.message);
      const duration = opts.duration ?? (opts.action ? ACTION_DURATION : DEFAULT_DURATION);
      timer.current = setTimeout(hide, duration);
    },
    [anim, hide],
  );

  useEffect(() => clearTimer, []);

  const api = useMemo<ToastApi>(
    () => ({
      show,
      success: (message, options) => show(message, { ...options, variant: 'success' }),
      error: (message, options) => show(message, { ...options, variant: 'error' }),
      hide,
    }),
    [show, hide],
  );

  return (
    <ToastContext.Provider value={api}>
      <View style={styles.root}>
        {children}
        {toast ? (
          <View
            pointerEvents="box-none"
            style={[styles.host, { bottom: insets.bottom + (toast.bottomOffset ?? spacing.xl) }]}
          >
            <Animated.View
              key={toast.id}
              style={{
                opacity: anim,
                transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
              }}
            >
              <Toast
                message={toast.message}
                variant={toast.variant}
                action={
                  toast.action
                    ? {
                        label: toast.action.label,
                        onPress: () => {
                          toast.action?.onPress();
                          hide();
                        },
                      }
                    : undefined
                }
              />
            </Animated.View>
          </View>
        ) : null}
      </View>
    </ToastContext.Provider>
  );
}

/** Show toasts from any screen inside <ToastProvider>. */
export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  host: {
    position: 'absolute',
    left: layout.screenPadding,
    right: layout.screenPadding,
  },
});
