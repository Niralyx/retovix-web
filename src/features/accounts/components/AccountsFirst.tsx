import { useNavigate } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { EmptyState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';

/** On pages that need accounts, before they were set up. `then`: what works after it. */
export function AccountsFirst({ icon, then }: { icon: LucideIcon; then: string }) {
  const navigate = useNavigate();
  return <EmptyState icon={icon} title="Accounts come first" description={`Enter your cash and bank balance once. ${then}`} action={<Button onClick={() => void navigate(ROUTES.accounts)}>Set Up Accounts</Button>} />;
}
