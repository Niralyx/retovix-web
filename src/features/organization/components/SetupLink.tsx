import { Link } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { useSettingUp } from '@/features/onboarding/hooks/useSettingUp';

/** Back to the checklist, while the shop is being set up. */
export function SetupLink() {
  if (!useSettingUp()) return null;
  return (
    <Link to={ROUTES.gettingStarted} className="rounded-md text-sm text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
      Back to Getting Started
    </Link>
  );
}
