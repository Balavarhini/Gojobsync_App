export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 64;
export const PASSWORD_RULE_HINT =
  'Use 8–64 characters with at least 1 letter and 1 number.';

/**
 * Validates password rules: 8–64 characters, at least 1 letter and 1 number.
 * Returns null if valid, or a user-friendly error message.
 */
export function validatePassword(pw: string): string | null {
  if (typeof pw !== 'string' || pw.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (pw.length > PASSWORD_MAX_LENGTH) {
    return `Password must be ${PASSWORD_MAX_LENGTH} characters or less.`;
  }
  if (!/[A-Za-z]/.test(pw)) {
    return 'Password must contain at least 1 letter.';
  }
  if (!/[0-9]/.test(pw)) {
    return 'Password must contain at least 1 number.';
  }
  return null;
}

