import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button, IconButton } from '@/components/ui/button';
import { Input } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { getErrorMessage } from '@/services/api-error';
import type { NamedRecord } from '../services/items.service';

interface ManageNamesDialogProps {
  title: string;
  /** "category", for the texts. */
  noun: string;
  names: NamedRecord[];
  onAdd: (name: string) => Promise<void>;
  onRemove: (name: NamedRecord) => Promise<void>;
  onClose: () => void;
}

/** Categories, brands and manufacturers, opened from their dropdowns. Every change is saved at once. */
export function ManageNamesDialog({ title, noun, names, onAdd, onRemove, onClose }: ManageNamesDialogProps) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();
  const [problem, setProblem] = useState<string>();
  /** The id that is being deleted, or "new". */
  const [busy, setBusy] = useState<string | null>(null);

  const run = async (what: string, change: () => Promise<void>) => {
    if (busy) return;
    setBusy(what);
    setProblem(undefined);
    try {
      await change();
    } catch (e) {
      setProblem(getErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };
  const add = () => {
    const name = text.trim();
    if (!name) return setError(`Enter a ${noun}`);
    if (names.some((other) => other.name.toLowerCase() === name.toLowerCase())) return setError(`This ${noun} is already in the list`);
    void run('new', async () => {
      await onAdd(name);
      setText('');
    });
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
        <Button type="submit" variant="outline" isLoading={busy === 'new'}>Add</Button>
      </form>
      {problem && <Alert variant="error" className="mt-3">{problem}</Alert>}
      {names.length ? (
        <ul className="mt-4 max-h-80 scrollbar-slim divide-y divide-line overflow-y-auto rounded-md border border-line text-sm">
          {names.map((record) => (
            <li key={record.id} className="flex min-h-10 items-center justify-between gap-2 px-3">
              <span className="min-w-0 break-words">{record.name}</span>
              <IconButton icon={Trash2} size="sm" label={`Delete ${record.name}`} isLoading={busy === record.id} onClick={() => void run(record.id, () => onRemove(record))} />
            </li>
          ))}
        </ul>
      ) : <p className="mt-4 text-sm text-muted">Nothing here yet. Add the first {noun}.</p>}
    </Modal>
  );
}
