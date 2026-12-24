import { Mail } from 'lucide-react';
import { type FocusEvent } from 'react';
import { fieldText } from '@/constants/field-text';
import { setNativeValue } from '@/utils/dom';
import { Input, type InputProps } from './Input';

export interface EmailInputProps extends Omit<InputProps, 'type' | 'inputMode'> {
  /** Show leading mail icon inside the control. */
  showIcon?: boolean;
  /** Trim whitespace and lowercase the email on blur (default: true). */
  normalizeOnBlur?: boolean;
}

/** Common email field with normalization, keyboard hints, clear button, and validation integration. */
export function EmailInput(props: EmailInputProps) {
  const {
    showIcon = false,
    normalizeOnBlur = true,
    leftIcon,
    placeholder = fieldText.emailPlaceholder,
    autoComplete = 'email',
    autoCapitalize = 'none',
    spellCheck = false,
    onBlur,
    ...rest
  } = props;

  const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
    if (normalizeOnBlur && !rest.readOnly && !rest.disabled) {
      const normalized = event.currentTarget.value.trim().toLowerCase();
      if (normalized !== event.currentTarget.value) {
        setNativeValue(event.currentTarget, normalized);
      }
    }
    onBlur?.(event);
  };

  return (
    <Input
      {...rest}
      type="email"
      inputMode="email"
      placeholder={placeholder}
      autoComplete={autoComplete}
      autoCapitalize={autoCapitalize}
      spellCheck={spellCheck}
      leftIcon={leftIcon ?? (showIcon ? Mail : undefined)}
      onBlur={handleBlur}
    />
  );
}
