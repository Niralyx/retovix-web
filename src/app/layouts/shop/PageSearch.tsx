import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SearchInput } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { uiText } from '@/constants/ui-text';
import { ALL_PAGES } from '@/config/navigation';
import { ROUTES } from '@/config/routes';

const pages = [
  ...ALL_PAGES.map(({ label, to = ROUTES.home }) => ({ label, to })),
  { label: 'Getting Started', to: ROUTES.gettingStarted },
  { label: 'New Item', to: ROUTES.newItem },
  { label: 'Import Items', to: ROUTES.importItems },
  { label: 'Item Import History', to: ROUTES.itemImportHistory },
  { label: 'Invite users', to: ROUTES.inviteUsers },
  { label: 'My organizations', to: ROUTES.organizations },
];

/** Finds a page by its name. Enter opens the first one. */
export function PageSearch({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const found = pages.filter((page) => page.label.toLowerCase().includes(text.trim().toLowerCase()));
  const open = (to: string) => {
    onClose();
    void navigate(to);
  };
  return (
    <Modal open onClose={onClose} title="Search pages" initialFocus={input}>
      <form onSubmit={(event) => { event.preventDefault(); if (found[0]) open(found[0].to); }}>
        <SearchInput ref={input} label="Page name" hideLabel placeholder="Type a page name" value={text} onChange={(event) => setText(event.target.value)} />
      </form>
      <ul className="mt-3 max-h-72 overflow-y-auto">
        {found.map((page) => (
          <li key={page.to}>
            <button type="button" onClick={() => open(page.to)} className="w-full rounded-md px-3 py-2 text-start text-sm hover:bg-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus">
              {page.label}
            </button>
          </li>
        ))}
      </ul>
      {found.length === 0 && <p role="status" className="px-3 py-2 text-sm text-muted">{uiText.noMenuMatch}</p>}
    </Modal>
  );
}
