/**
 * TextArea — multiline TextField (min height 96) for notes, special instructions, reasons.
 *
 * Takes every TextField prop except `multiline`. When `maxLength` is set the "0/200" counter is shown
 * inside the box (turn it off with `showCount={false}`).
 *
 * Example: <TextArea label="Note for the restaurant (optional)" placeholder="e.g. Please call when you arrive" maxLength={200} />
 */
import { TextField, type TextFieldProps } from './TextField';

export type TextAreaProps = Omit<TextFieldProps, 'multiline'>;

export function TextArea({ maxLength, showCount, ...props }: TextAreaProps) {
  return (
    <TextField
      {...props}
      multiline
      maxLength={maxLength}
      showCount={showCount ?? Boolean(maxLength)}
      numberOfLines={4}
    />
  );
}
