import { X } from 'lucide-react';
import { useState } from 'react';
import { Button, IconButton } from '@/components/ui/button';
import { Input } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';

interface ManageNamesDialogProps {
  title: string;
  /** "category", for the texts. */
  noun: string;
  names: string[];
  /** Only names added on this page can be removed again. */
  added: string[];
  onAdd: (name: string) => void;
  onRemove: (name: string) => void;
  onClose: () => void;
}

/** Categories, brands and manufacturers, opened from their dropdowns. */
export function ManageNamesDialog({ title, noun, names, added, onAdd, onRemove, onClose }: ManageNamesDialogProps) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();
  const add = () => {
    const name = text.trim();
    if (!name) return setError(`Enter a ${noun}`);
    if (names.some((other) => other.toLowerCase() === name.toLowerCase())) return setError(`This ${noun} is already in the list`);
    onAdd(name);
    setText('');
  };
  return (
    <Modal open onClose={onClose} title={title} footer={<Button onClick={onClose}>Done</Button>}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          add();
        }}
        className="flex items-start gap-2"
      >
        <Input
          label={`New ${noun}`} hideLabel placeholder={`New ${noun}`} maxLength={60} className="flex-1" value={text} error={error}
          onChange={(event) => {
            setText(event.target.value);
            setError(undefined);
          }}
        />
        <Button type="submit" variant="outline">Add</Button>
      </form>
      {names.length ? (
        <ul className="mt-4 divide-y divide-line rounded-md border border-line text-sm">
          {names.map((name) => (
            <li key={name} className="flex min-h-10 items-center justify-between gap-2 px-3">
              <span className="min-w-0 break-words">{name}</span>
              {added.includes(name) && <IconButton icon={X} size="sm" label={`Remove ${name}`} onClick={() => onRemove(name)} />}
            </li>
          ))}
        </ul>
      ) : <p className="mt-4 text-sm text-muted">Nothing here yet. Add the first {noun}.</p>}
    </Modal>
  );
}
