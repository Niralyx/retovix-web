import { useState } from 'react';
import { generatePath, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { toast } from '@/components/ui/toast';
import { ROUTES } from '@/config/routes';
import { getErrorMessage } from '@/services/api-error';
import { useMarkRead, useReleases } from '../hooks/useReleases';
import { highlightsOf } from '../utils/release-text';
import { TextList } from './EntryList';

const LATER = 'whats-new-later';

/** Announces a new version. The server remembers who has read it; closing only puts it off until the next visit. */
export function WhatsNewDialog() {
  const { data } = useReleases();
  const markRead = useMarkRead();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [later, setLater] = useState(() => sessionStorage.getItem(LATER));
  const release = data?.items.find(({ id }) => id === data.unreadId);
  // The page of the version says it all, and marks it as read.
  if (!release || later === release.id || pathname.startsWith(ROUTES.versions)) return null;

  const close = () => {
    sessionStorage.setItem(LATER, release.id);
    setLater(release.id);
  };
  return (
    <Modal
      open onClose={close} busy={markRead.isPending} title={`What's new in version ${release.number}`} description={release.description}
      footer={(
        <>
          <Button variant="outline" onClick={() => void navigate(generatePath(ROUTES.version, { number: release.number }))}>See All Changes</Button>
          <Button isLoading={markRead.isPending} onClick={() => markRead.mutate(release.id, { onError: (error) => void toast.error(getErrorMessage(error)) })}>Mark as Read</Button>
        </>
      )}
    >
      <TextList texts={highlightsOf(release, 5).map(({ text }) => text)} />
    </Modal>
  );
}
