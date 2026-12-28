import { PlanFull } from '@/features/organization/components/PlanFull';
import type { Staff } from '../services/staff.service';

/** Null: no limit. */
export const placesLeft = ({ places: { used, most } }: Staff) => (most === null ? null : Math.max(0, most - used));

/** How many people the plan allows. Nothing on a plan without a limit. */
export function PlacesLeft({ staff }: { staff: Staff }) {
  const { used, most, planName } = staff.places;
  if (most === null) return null;
  if (used >= most) return <PlanFull text={`The ${planName} plan has places for ${most} people, with the owner and open invitations. All are taken.`} />;
  return <p className="text-sm text-muted">{`${used} of ${most} places of the ${planName} plan are taken, with open invitations.`}</p>;
}
