/**
 * ReasonDialog — ConfirmDialog with a required reason/note (reject order, cancel order,
 * reject payment, mark refunded). Confirm stays disabled until the text has 3+ characters
 * (the server's minimum).
 *
 * | Prop         | Type                     | Default            | Notes |
 * |--------------|--------------------------|--------------------|-------|
 * | visible      | boolean                  | —                  | |
 * | title        | string                   | —                  | |
 * | message      | string                   | —                  | |
 * | label        | string                   | 'Reason'           | Field label. |
 * | placeholder  | string                   | —                  | |
 * | confirmLabel | string                   | 'Confirm'          | |
 * | tone         | 'primary' \| 'danger'    | 'danger'           | |
 * | onConfirm    | (text: string) => void   | —                  | Gets the trimmed text. |
 * | onCancel     | () => void               | —                  | |
 * | loading      | boolean                  | false              | |
 * | error        | string                   | —                  | Server message under the field. |
 * | testID       | string                   | 'reason-dialog'    | |
 */
import { useState } from 'react';
import { ConfirmDialog, TextArea } from '../ui';

export interface ReasonDialogProps {
  visible: boolean;
  title: string;
  message?: string;
  label?: string;
  placeholder?: string;
  confirmLabel?: string;
  tone?: 'primary' | 'danger';
  onConfirm: (text: string) => void;
  onCancel: () => void;
  loading?: boolean;
  error?: string;
  testID?: string;
}

export const MIN_REASON = 3;
const MAX_REASON = 300;

export function ReasonDialog({
  visible,
  title,
  message,
  label = 'Reason',
  placeholder,
  confirmLabel = 'Confirm',
  tone = 'danger',
  onConfirm,
  onCancel,
  loading = false,
  error,
  testID = 'reason-dialog',
}: ReasonDialogProps) {
  const [text, setText] = useState('');
  const [prevVisible, setPrevVisible] = useState(visible);
  if (prevVisible !== visible) {
    setPrevVisible(visible);
    if (visible) setText('');
  }
  const trimmed = text.trim();

  return (
    <ConfirmDialog
      visible={visible}
      title={title}
      message={message}
      confirmLabel={confirmLabel}
      tone={tone}
      loading={loading}
      confirmDisabled={trimmed.length < MIN_REASON}
      onConfirm={() => onConfirm(trimmed)}
      onCancel={onCancel}
      testID={testID}
    >
      <TextArea
        label={label}
        placeholder={placeholder}
        value={text}
        onChangeText={setText}
        maxLength={MAX_REASON}
        error={error}
        helperText={`At least ${MIN_REASON} characters`}
        testID={`${testID}-input`}
      />
    </ConfirmDialog>
  );
}
