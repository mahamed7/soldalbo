import { View } from 'react-native';
import { colors } from '../theme';
import { ErrorState } from './ui';

/** A build without a usable server address (see src/config/api.ts). Only a new build fixes it. */
export function ApiConfigErrorScreen({ message }: { message: string }) {
  return (
    <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.background }}>
      <ErrorState title="This app is not set up yet" message={message} testID="api-config-error" />
    </View>
  );
}
