import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { uiText } from '@/constants/ui-text';
import { cn } from '@/lib/cn';
import { useFind } from './useFind';

/** One box for everything: a page, an action, an item, a customer or a bill. Enter opens the marked line. */
export function FindOrDo({ onClose }: { onClose: () => void }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [marked, setMarked] = useState(0);
  const { found, waiting, failed, retry } = useFind(text.trim(), search);
  const active = Math.min(marked, found.length - 1);
  const open = (to: string) => {
    onClose();
    void navigate(to);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    const chosen = found[active];
    if (step && found.length) {
      event.preventDefault();
      const next = (active + step + found.length) % found.length;
      setMarked(next);
      document.getElementById(`${id}-${next}`)?.scrollIntoView?.({ block: 'nearest' });
    } else if (event.key === 'Enter' && chosen) {
      event.preventDefault();
      open(chosen.to);
    }
  };
  return (
    <Modal open onClose={onClose} title="Find or do" initialFocus={input} fullScreenOnMobile>
      <SearchInput
        ref={input} label="Find or do" hideLabel placeholder="Item, bill, customer, or “new item”" maxLength={100} debounceMs={200}
        role="combobox" aria-expanded={found.length > 0} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={found.length ? `${id}-${active}` : undefined}
        value={text} onKeyDown={onKeyDown} onSearch={(next) => setSearch(next.trim())}
        onChange={(event) => {
          setText(event.target.value);
          setMarked(0);
        }}
      />
      <div id={`${id}-list`} role="listbox" aria-label="Results" className="mt-3 scrollbar-slim overflow-y-auto sm:h-96">
        {found.map(({ group, label, detail, to }, i) => (
          <div key={`${group}-${to}-${label}`} role="presentation">
            {found[i - 1]?.group !== group && <p role="presentation" className="px-3 pt-3 pb-1 text-xs font-semibold text-muted">{group}</p>}
            {/* eslint-disable-next-line jsx-a11y-x/click-events-have-key-events -- keys are handled by the field through aria-activedescendant */}
            <div
              id={`${id}-${i}`} role="option" tabIndex={-1} aria-selected={i === active} onMouseDown={(event) => event.preventDefault()} onMouseMove={() => setMarked(i)} onClick={() => open(to)}
              className={cn('flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-md px-3 text-sm', i === active && 'bg-subtle')}
            >
              <span className="min-w-0 truncate font-medium">{label}</span>{detail && <span className="shrink-0 text-muted">{detail}</span>}
            </div>
          </div>
        ))}
      </div>
      <div role="status" className="min-h-6 px-3 pt-2 text-sm text-muted">
        {failed ? <span className="flex items-center gap-3">Items, customers and bills could not be searched.<Button variant="link" size="sm" className="px-0" onClick={retry}>{uiText.retry}</Button></span>
          : waiting ? 'Searching…' : found.length === 0 && 'Nothing found'}
      </div>
    </Modal>
  );
}
