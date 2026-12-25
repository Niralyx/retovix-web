import { cn } from '@/lib/cn';

/** The shop at night, behind the pages outside the app. The parent needs `relative isolate bg-ink`. */
export const ShopBackdrop = ({ className }: { className?: string }) => (
  <img src="/images/shop-night.svg" alt="" aria-hidden="true" className={cn('pointer-events-none absolute inset-0 -z-10 size-full object-cover object-bottom select-none', className)} />
);
