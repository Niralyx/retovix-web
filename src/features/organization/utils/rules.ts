export const emailRules = {
  required: 'Enter your email address',
  pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' },
};

/** The server also refuses passwords with the name, email or phone number in them. */
export const newPasswordRules = {
  required: 'Enter a password',
  minLength: { value: 8, message: 'Use at least 8 characters' },
};
