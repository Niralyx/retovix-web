import { Badge } from '@/components/ui/badge';
import type { Subscription } from '../types/organization.types';

export function SubscriptionBadge({ subscription: { planName, status, trialDaysLeft } }: { subscription: Subscription }) {
  if (status === 'trial_ended') return <Badge variant="warning" size="sm">{planName}: trial ended</Badge>;
  if (status === 'trialing') {
    return <Badge variant="info" size="sm">{planName} trial: {trialDaysLeft} day{trialDaysLeft === 1 ? '' : 's'} left</Badge>;
  }
  return <Badge variant="info" size="sm">{planName} plan</Badge>;
}
