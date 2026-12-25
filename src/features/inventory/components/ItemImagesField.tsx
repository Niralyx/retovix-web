import { ArrowUp, CircleArrowUp, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { FilePreview } from '@/components/ui/fields/upload/FilePreview';
import { checkFiles } from '@/components/ui/fields/upload/file-rules';
import { fieldText } from '@/constants/field-text';
import { cn } from '@/lib/cn';
import { MAX_IMAGE_SIZE, MAX_IMAGES } from '../data/options';
import type { ItemImage, ItemImages } from '../types/item.types';
import { SavedPicture } from './SavedPicture';

const ACCEPT = 'image/png,image/jpeg,image/webp';

/** Front, rear and other pictures of an item. */
export function ItemImagesField({ value, onChange, error }: { value: ItemImages; onChange: (value: ItemImages) => void; error?: string | undefined }) {
  const [problems, setProblems] = useState<string[]>([]);
  const { front, rear, others } = value;
  const all = [front, rear, ...others].filter((file) => file !== null);

  const take = (files: File[], save: (accepted: File[]) => ItemImages) => {
    const chosen = all.filter((image) => image instanceof File);
    const { accepted: right, problems: found } = checkFiles(files, chosen, { accept: ACCEPT, maxSize: MAX_IMAGE_SIZE });
    // Saved pictures count too.
    const accepted = right.slice(0, Math.max(0, MAX_IMAGES - all.length));
    setProblems(accepted.length < right.length ? [...found, fieldText.fileCount(MAX_IMAGES)] : found);
    if (accepted.length) onChange(save(accepted));
  };
  const change = (next: ItemImages) => {
    setProblems([]);
    onChange(next);
  };

  return (
    <div role="group" aria-label="Images" className="grid w-full max-w-md grid-cols-2 gap-4 self-start rounded-md border border-line bg-surface p-4 text-sm">
      <div className="flex flex-col gap-4">
        {(['front', 'rear'] as const).map((side) => {
          const file = value[side];
          const name = side === 'front' ? 'Front' : 'Rear';
          return (
            <div key={side} className="flex flex-col gap-2">
              <p>{name}</p>
              {file ? <Picture file={file} name={`${name} image`} className="h-20" onRemove={() => change({ ...value, [side]: null })} /> : (
                <DropArea label={`Upload ${name} Image`} className="h-20" onFiles={(files) => take(files.slice(0, 1), ([image]) => ({ ...value, [side]: image ?? null }))}>
                  <span className="flex items-center gap-1.5"><ArrowUp aria-hidden className="size-4 shrink-0 text-primary" />Upload {name} Image</span>
                </DropArea>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex flex-col gap-2">
        <p>Other Images</p>
        <DropArea label="Add other images" multiple className={others.length ? 'h-20' : 'flex-1'} onFiles={(files) => take(files, (accepted) => ({ ...value, others: [...others, ...accepted] }))}>
          <CircleArrowUp aria-hidden className="size-5 text-primary" />
          <span className="font-medium">Drag & Drop Images</span>
          {!others.length && <span className="text-xs text-muted">Up to {MAX_IMAGES} images with front and rear, each not more than 5 MB.</span>}
        </DropArea>
        {others.length > 0 && (
          <ul className="grid max-h-32 scrollbar-slim grid-cols-2 gap-2 overflow-y-auto">
            {others.map((file, i) => (
              <li key={file instanceof File ? `${file.name}-${file.size}-${file.lastModified}` : file.id}>
                <Picture file={file} name={`Other image ${i + 1}`} className="h-14" onRemove={() => change({ ...value, others: others.filter((other) => other !== file) })} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <div aria-live="polite" className="col-span-2 text-xs text-danger empty:hidden">{[...problems, ...(error ? [error] : [])].map((problem) => <p key={problem}>{problem}</p>)}</div>
    </div>
  );
}

const Picture = ({ file, name, className, onRemove }: { file: ItemImage; name: string; className: string; onRemove: () => void }) => (
  <div className={cn('relative overflow-hidden rounded-md border border-line', className)}>
    {file instanceof File ? <FilePreview file={file} alt={name} className="size-full object-contain" /> : <SavedPicture id={file.id} alt={name} />}
    <button type="button" aria-label={`Remove ${name.toLowerCase()}`} onClick={onRemove} className="absolute end-1 top-1 grid size-6 place-items-center rounded-md border border-line bg-surface text-muted hover:text-danger focus-visible:outline-2 focus-visible:outline-focus">
      <X aria-hidden className="size-3.5" />
    </button>
  </div>
);

function DropArea({ label, multiple = false, className, onFiles, children }: { label: string; multiple?: boolean; className: string; onFiles: (files: File[]) => void; children: ReactNode }) {
  const [over, setOver] = useState(false);
  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        onFiles([...event.dataTransfer.files]);
      }}
      className={cn(
        'relative flex flex-col items-center justify-center gap-1 rounded-md border border-dashed border-control-line px-2 text-center has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus',
        over ? 'bg-primary-subtle' : 'hover:bg-subtle', className,
      )}
    >
      {children}
      {/* Covers the area, so click, keyboard and screen readers all work. */}
      <input
        type="file" accept={ACCEPT} multiple={multiple} aria-label={label} title=""
        onChange={(event) => {
          onFiles([...(event.target.files ?? [])]);
          event.target.value = '';
        }}
        className="absolute inset-0 cursor-pointer opacity-0"
      />
    </div>
  );
}
