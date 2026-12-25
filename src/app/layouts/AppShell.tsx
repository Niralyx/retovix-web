import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { filterNav } from '@/components/layout/navigation';
import { APP_NAV, areaOf, NAV_AREAS, SETTINGS_AREA } from '@/config/navigation';
import { usePermission } from '@/features/auth';
import { WhatsNewDialog } from '@/features/releases';
import { useKeyboardShortcut } from '@/hooks/useKeyboardShortcut';
import { AppLayout } from './AppLayout';
import { FindOrDo } from './shop/FindOrDo';
import { PhoneBar } from './shop/PhoneBar';
import { TopBar } from './shop/TopBar';

/** The frame around every shop page: a bar on top, and one for the thumb on phones. */
export function AppShell() {
  const { can } = usePermission();
  const { pathname } = useLocation();
  const [finding, setFinding] = useState(false);
  useKeyboardShortcut('k', () => setFinding(true));
  const areas = filterNav(NAV_AREAS, can);
  const open = areaOf(pathname);
  const current = open && filterNav([open], can)[0];
  return (
    <AppLayout
      nav={APP_NAV} can={can} menu={false}
      topbar={<TopBar areas={[...areas, ...filterNav([SETTINGS_AREA], can)]} current={current} onFind={() => setFinding(true)} />}
      // Five parts fit there; phones open the settings from the account menu.
      bottom={<PhoneBar areas={areas} current={current} />}
      floating={<>{finding && <FindOrDo onClose={() => setFinding(false)} />}<WhatsNewDialog /></>}
    />
  );
}
