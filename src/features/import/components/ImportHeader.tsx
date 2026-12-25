import { X } from 'lucide-react';
import type { ReactNode, Ref } from 'react';
import { IconButton } from '@/components/ui/button';

/** Title and close button of every import page. */
export const ImportHeader = ({ title, titleRef, onClose, children }: { title: string; titleRef?: Ref<HTMLHeadingElement>; onClose: () => void; children?: ReactNode }) => (
  <header className="sticky top-0 z-(--z-sticky) border-b border-line bg-surface px-14 py-3 text-center">
    <h1 ref={titleRef} tabIndex={-1} className="text-lg font-medium outline-none">{title}</h1>
    {children}
    <IconButton icon={X} label="Close" className="absolute end-3 top-2.5 text-danger md:end-5" onClick={onClose} />
  </header>
);
