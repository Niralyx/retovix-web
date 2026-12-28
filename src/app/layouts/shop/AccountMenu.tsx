import { Building2, CircleHelp, CreditCard, LogOut, Megaphone, Settings, UserRound, type LucideIcon } from 'lucide-react';
import { generatePath, useNavigate } from 'react-router-dom';
import { filterNav } from '@/components/layout/navigation';
import { Avatar } from '@/components/ui/avatar';
import { DropdownMenu, type MenuItem } from '@/components/ui/dropdown-menu';
import { env } from '@/config/env';
import { firstPage, SETTINGS_AREA } from '@/config/navigation';
import { ROUTES } from '@/config/routes';
import { uiText } from '@/constants/ui-text';
import { useAuth, usePermission } from '@/features/auth';
import { useCurrentOrganization } from '@/features/organization/hooks/useCurrentOrganization';
import { useTheme } from '@/hooks/useTheme';

/** Settings, plan, account and look, all in one place. */
export function AccountMenu() {
  const { user, signOut } = useAuth();
  const { can } = usePermission();
  const organization = useCurrentOrganization();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  if (!user) return null;
  const [settings] = filterNav([SETTINGS_AREA], can);
  const go = (label: string, icon: LucideIcon, to: string, description?: string): MenuItem => ({ label, icon, href: to, onSelect: () => void navigate(to), ...(description && { description }) });
  const help = `${env.siteUrl}/contact`;
  const plan = () => {
    if (!organization || !can('business.manage')) return [];
    const { planName, status, trialDaysLeft } = organization.subscription;
    const left = status === 'trial_ended' ? 'The trial has ended' : status === 'trialing' ? `Trial, ${trialDaysLeft} day${trialDaysLeft === 1 ? '' : 's'} left` : undefined;
    return [go(`${planName} plan`, CreditCard, generatePath(ROUTES.billing, { organizationId: organization.tenantId }), left)];
  };
  return (
    <DropdownMenu
      placement="bottom-end"
      header={<div className="max-w-56 text-sm"><p className="truncate font-medium">{user.name}</p><p className="truncate text-muted">{user.email}</p></div>}
      items={[
        ...(settings ? [go(SETTINGS_AREA.label, Settings, firstPage(settings))] : []),
        ...plan(),
        go("What's New", Megaphone, ROUTES.versions),
        { label: 'Help', icon: CircleHelp, href: help, description: 'Opens our website', onSelect: () => void window.open(help, '_blank', 'noopener') },
        { kind: 'separator' },
        go('My profile', UserRound, ROUTES.profile),
        go('My organizations', Building2, ROUTES.organizations),
        { kind: 'separator' },
        { label: 'Dark look', checked: theme === 'dark', onSelect: () => setTheme(theme === 'dark' ? 'light' : 'dark') },
        { label: 'Sign out', icon: LogOut, onSelect: () => void signOut().catch(() => undefined) },
      ]}
      trigger={(props) => (
        <button type="button" {...props} aria-label={uiText.account(user.name)} className="shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
          <Avatar decorative size="sm" name={user.name} src={user.avatarUrl} />
        </button>
      )}
    />
  );
}
