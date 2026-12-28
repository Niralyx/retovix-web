import { Maximize, Minimize } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { IconButton } from '@/components/ui/button';
import { toast } from '@/components/ui/toast';

const subscribe = (run: () => void) => {
  document.addEventListener('fullscreenchange', run);
  return () => document.removeEventListener('fullscreenchange', run);
};

/** Hides the bars of the browser, and brings them back. Not there where the browser cannot do it, like on an iPhone. */
export function FullscreenButton({ size, className }: { size?: 'sm' | 'md'; className?: string }) {
  const full = useSyncExternalStore(subscribe, () => document.fullscreenElement !== null, () => false);
  if (!document.fullscreenEnabled) return null;
  const change = async () => {
    try {
      await (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
    } catch {
      toast.error('This browser did not allow the full screen.');
    }
  };
  return <IconButton icon={full ? Minimize : Maximize} label={full ? 'Leave full screen' : 'Full screen'} onClick={() => void change()} {...(size && { size })} {...(className && { className })} />;
}
