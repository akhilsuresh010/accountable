import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';
import { ApiError } from '../../api/client';

export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s.]+$/;
export const WEBSITE_RE = /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?(\/\S*)?$/i;

export function applyApiErrors<T extends FieldValues>(
  err: unknown,
  setError: UseFormSetError<T>,
  mapField: (field: string) => FieldPath<T> | null = (f) => f as FieldPath<T>,
): string | null {
  if (!(err instanceof ApiError)) return 'Something went wrong. Please try again.';
  if (err.status === 422) {
    const list =
      err.errors.length > 0
        ? err.errors
        : err.field
          ? [{ field: err.field, message: err.message }]
          : [];
    let mapped = false;
    for (const item of list) {
      const target = mapField(item.field);
      if (target) {
        setError(target, { message: item.message });
        mapped = true;
      }
    }
    if (mapped) return null;
  }
  return err.message;
}
