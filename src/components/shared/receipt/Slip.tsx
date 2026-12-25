import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** White paper with a torn lower edge. */
export const Slip = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className="receipt-edge bg-surface text-sm text-foreground"><div className={cn('px-5 pt-5 pb-6', className)}>{children}</div></div>
);

/** A dashed line above a part of a bill. */
export const SlipPart = ({ children }: { children: ReactNode }) => <div className="mt-3 flex flex-col gap-1 border-t border-dashed border-control-line pt-3 tabular-nums">{children}</div>;

export const SlipRow = ({ name, value, strong }: { name: ReactNode; value: ReactNode; strong?: boolean }) => (
  <p className={cn('flex justify-between gap-3', strong && 'text-base font-semibold')}><span className="min-w-0 break-words">{name}</span><span className="shrink-0">{value}</span></p>
);

export interface SlipSeller {
  name: string;
  legalName: string;
  address: string[];
  phone: string;
  taxNumber: string;
}

/** The shop, at the top of its bills. */
export const SlipHead = ({ seller: { name, legalName, address, phone, taxNumber } }: { seller: SlipSeller }) => (
  <div className="text-center">
    <p className="text-base font-semibold break-words">{name}</p>
    {legalName && legalName !== name && <p className="break-words">{legalName}</p>}
    {address.map((text) => <p key={text} className="break-words">{text}</p>)}
    {phone && <p>Phone: {phone}</p>}
    {taxNumber && <p>{`GSTIN: ${taxNumber}`}</p>}
  </div>
);
