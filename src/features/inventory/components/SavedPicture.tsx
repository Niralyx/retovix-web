import { ImageOff } from 'lucide-react';
import { Spinner } from '@/components/ui/loader';
import { useItemImage } from '../hooks/useItems';

/** A picture of a saved item. */
export function SavedPicture({ id, alt }: { id: string; alt: string }) {
  const { data, isError } = useItemImage(id);
  if (data) return <img src={data.url} alt={alt} className="size-full object-contain" />;
  return (
    <span className="grid size-full place-items-center text-muted">
      {isError ? <ImageOff role="img" aria-label={`${alt} could not be loaded`} className="size-4" /> : <Spinner />}
    </span>
  );
}
