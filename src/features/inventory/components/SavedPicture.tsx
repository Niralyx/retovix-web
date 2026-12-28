import { ImageOff } from 'lucide-react';
import { Spinner } from '@/components/ui/loader';
import { cn } from '@/lib/cn';
import { useItemImage } from '../hooks/useItems';

/** A picture of a saved item. */
export function SavedPicture({ id, alt, className }: { id: string; alt: string; className?: string }) {
  const { data, isError } = useItemImage(id);
  if (data) return <img src={data.url} alt={alt} className={cn('size-full object-contain', className)} />;
  return (
    <span className="grid size-full place-items-center text-muted">
      {isError ? <ImageOff role="img" aria-label={`${alt} could not be loaded`} className="size-4" /> : <Spinner />}
    </span>
  );
}
