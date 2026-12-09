/**
 * Form helpers shared by every react-hook-form + zod form (auth, profile, addresses, admin forms).
 *
 * - `applyServerError(error, setError, { fields, fieldMap, messages })` puts AppError.details
 *   ([{ path, message }]) on the matching fields and returns the message to show above the submit
 *   button (or null when every detail landed on a field).
 * - `passwordSchema`, `PASSWORD_RULES`: the password policy (8+ characters, a letter and a digit),
 *   same rules as server/src/validators/common.js.
 * - `identifierSchema` / `normalizeIdentifier`: "phone or email" login fields.
 * - `phoneSchema`: Somaliland phone (any format normalizePhone accepts).
 */
import { z } from 'zod';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { AppError } from '../../api/client';
import { normalizePhone } from '../../utils/phone';

export const GENERIC_ERROR = 'Something went wrong. Please try again.';

export const PASSWORD_RULES: readonly { label: string; test: (value: string) => boolean }[] = [
  { label: '8+ characters', test: (v) => v.length >= 8 },
  { label: 'A letter', test: (v) => /[A-Za-z]/.test(v) },
  { label: 'A number', test: (v) => /\d/.test(v) },
];

export const passwordSchema = z
  .string()
  .min(1, 'Enter a password')
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/\d/, 'Password must contain a number');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const looksLikeEmail = (value: string) => value.includes('@');

export const isValidEmail = (value: string) => EMAIL.test(value.trim());

export const identifierSchema = z
  .string()
  .trim()
  .min(1, 'Enter your phone number or email')
  .refine(
    (v) => (looksLikeEmail(v) ? isValidEmail(v) : normalizePhone(v) !== null),
    'Enter a valid phone number or email',
  );

/** "063 400 0001" → "+252634000001"; " Amina@Example.com " → "amina@example.com". */
export function normalizeIdentifier(value: string): string {
  const trimmed = value.trim();
  if (looksLikeEmail(trimmed)) return trimmed.toLowerCase();
  return normalizePhone(trimmed) ?? trimmed;
}

export const phoneSchema = z
  .string()
  .trim()
  .min(1, 'Enter your phone number')
  .refine((v) => normalizePhone(v) !== null, 'Enter a valid Somaliland phone number');

export interface ServerErrorOptions<T extends FieldValues> {
  /** Form fields that may receive a server message. */
  fields: readonly Path<T>[];
  /** Server path → form field when the names differ (e.g. { newPassword: 'password' }). */
  fieldMap?: Partial<Record<string, Path<T>>>;
  /** Replace the server message for some error codes (e.g. { INVALID_CREDENTIALS: '…' }). */
  messages?: Partial<Record<string, string>>;
}

/**
 * Maps a failed request onto the form. Returns the form-level message, or null when every
 * server detail was shown on a field. The first mapped field gets focus.
 */
export function applyServerError<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  { fields, fieldMap, messages }: ServerErrorOptions<T>,
): string | null {
  if (!(error instanceof AppError)) return GENERIC_ERROR;

  const override = messages?.[error.code];
  if (override) return override;

  const details = error.details ?? [];
  let mapped = 0;
  for (const detail of details) {
    const field =
      fieldMap?.[detail.path] ??
      (fields.includes(detail.path as Path<T>) ? (detail.path as Path<T>) : undefined);
    if (!field) continue;
    setError(field, { type: 'server', message: detail.message }, { shouldFocus: mapped === 0 });
    mapped += 1;
  }

  if (mapped > 0 && mapped === details.length) return null;
  return error.message || GENERIC_ERROR;
}
