import { UserMenu } from '@/components/layout/navbar';
import { APP_NAV } from '@/config/navigation';
import type { Permission } from '@/config/permissions';
import { useAuth, usePermission } from '@/features/auth';
import { AppLayout } from './AppLayout';

/** The frame around every page: menu, navbar, account. */
export function AppShell() {
  const { user, signOut } = useAuth();
  const { can } = usePermission();
  return (
    <AppLayout
      nav={APP_NAV}
      can={(permission) => can(permission as Permission)}
      navbar={{
        right: (
          <>
            {user && (
              <UserMenu
                user={user}
                onSignOut={() => void signOut().catch(() => undefined)}
              />
            )}
          </>
        ),
      }}
    />
  );
}
