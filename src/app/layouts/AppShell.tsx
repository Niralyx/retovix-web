import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { filterNav } from '@/components/layout/navigation';
import { useSidebar } from '@/components/layout/sidebar';
import { Drawer } from '@/components/ui/modal';
import { uiText } from '@/constants/ui-text';
import { APP_NAV, areaOf } from '@/config/navigation';
import { useKeyboardShortcut } from '@/hooks/useKeyboardShortcut';
import { usePermission } from '@/features/auth';
import { QuickStart } from '@/features/onboarding/components/QuickStart';
import { WhatsNewDialog } from '@/features/releases';
import { AppLayout } from './AppLayout';
import { PageSearch } from './shop/PageSearch';
import { ShopMenu } from './shop/ShopMenu';
import { ShopRail } from './shop/ShopRail';
import { ShopTopbar } from './shop/ShopTopbar';

/** The frame around every shop page: icon rail, menu, tabs. */
export function AppShell() {
  return <AppLayout nav={APP_NAV} can={usePermission().can} menu={<ShopSidebar />} topbar={<ShopTopbar />} floating={<><QuickStart /><WhatsNewDialog /></>} />;
}

function ShopSidebar() {
  const { pathname } = useLocation();
  const { isCollapsed, isMobileOpen, closeMobile } = useSidebar();
  const [searching, setSearching] = useState(false);
  useKeyboardShortcut('k', () => setSearching(true));
  const { can } = usePermission();
  const current = areaOf(pathname);
  const area = filterNav([current], can)[0] ?? { ...current, items: [] };
  return (
    <>
      <aside className="hidden shrink-0 lg:flex">
        <ShopRail areaId={area.id} onSearch={() => setSearching(true)} collapsible />
        {!isCollapsed && <div className="flex w-menu"><ShopMenu key={area.id} area={area} /></div>}
      </aside>
      <Drawer open={isMobileOpen} onClose={closeMobile} side="left" size="sm" title={uiText.mainMenu}>
        <div className="-m-4 flex min-h-[calc(100%+2rem)]">
          <ShopRail areaId={area.id} onNavigate={closeMobile} onSearch={() => { closeMobile(); setSearching(true); }} />
          <ShopMenu key={area.id} area={area} onNavigate={closeMobile} />
        </div>
      </Drawer>
      {searching && <PageSearch onClose={() => setSearching(false)} />}
    </>
  );
}
