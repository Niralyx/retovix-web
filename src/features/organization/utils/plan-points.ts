import type { PlanLimits } from '../types/organization.types';

/** What a plan gives, in words. The first two are its size. */
export const planPoints = ({ maxStores, maxPeople, features }: PlanLimits) => [
  maxStores === null ? 'Any number of stores' : maxStores === 1 ? '1 store' : `Up to ${maxStores} stores`,
  maxPeople === null ? 'Any number of people' : `${maxPeople} people, with you`,
  'Billing, items, stock and GST bills',
  ...(features.includes('reports') ? ['Sales, item and tax reports'] : []),
  ...(features.includes('imports') ? ['Import from Excel and CSV'] : []),
  features.includes('roles') ? 'All roles, and access per store' : 'Manager and cashier roles',
  ...(features.includes('support') ? ['Your questions answered first'] : []),
];
