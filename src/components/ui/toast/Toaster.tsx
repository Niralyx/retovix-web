import { Toaster as Sonner } from 'sonner';
import { uiText } from '@/constants/ui-text';

export interface ToasterProps {
  /** Older ones wait until there is room. */
  max?: number;
}

/** Mount once, near the app root. Below the top bar, so that it covers no menu and no button of a page. */
export function Toaster({ max = 3 }: ToasterProps) {
  return (
    <div data-toaster>
      <Sonner
        position="top-center" expand visibleToasts={max} gap={8} containerAriaLabel={uiText.notifications}
        offset={{ top: 'calc(var(--spacing-header) + 0.5rem)' }} mobileOffset={{ top: 'calc(var(--spacing-header) + 0.5rem)', left: 16, right: 16 }}
        style={{ zIndex: 'var(--z-toast)', fontFamily: 'inherit' }} toastOptions={{ className: 'w-full' }}
      />
    </div>
  );
}
