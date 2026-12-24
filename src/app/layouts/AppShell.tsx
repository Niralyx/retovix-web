import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useSidebar } from '@/components/layout/sidebar';
import { Drawer } from '@/components/ui/modal';
import { uiText } from '@/constants/ui-text';
import { APP_NAV, areaOf } from '@/config/navigation';
import { useKeyboardShortcut } from '@/hooks/useKeyboardShortcut';
import { QuickStart } from '@/features/onboarding/components/QuickStart';
import { AppLayout } from './AppLayout';
import { PageSearch } from './shop/PageSearch';
import { ShopMenu } from './shop/ShopMenu';
import { ShopRail } from './shop/ShopRail';
import { ShopTopbar } from './shop/ShopTopbar';

/** The frame around every shop page: icon rail, menu, tabs. */
export function AppShell() {
  return <AppLayout nav={APP_NAV} menu={<ShopSidebar />} topbar={<ShopTopbar />} floating={<QuickStart />} />;
}

function ShopSidebar() {
  const { pathname } = useLocation();
  const { isCollapsed, isMobileOpen, closeMobile } = useSidebar();
  const [searching, setSearching] = useState(false);
  useKeyboardShortcut('k', () => setSearching(true));
  const area = areaOf(pathname);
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
