export const emailRules = {
  required: 'Enter your email address',
  pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' },
};

/** The server also refuses passwords with the name, email or phone number in them. */
export const newPasswordRules = {
  required: 'Enter a password',
  minLength: { value: 8, message: 'Use at least 8 characters' },
};

const GSTIN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i;
export const gstinRule = (value: string) => !value.trim() || GSTIN.test(value.trim()) || 'Enter a valid 15 digit GSTIN number';
