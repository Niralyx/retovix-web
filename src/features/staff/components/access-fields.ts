import type { Staff, Stores } from '../services/staff.service';

/** One store needs no question. */
export const asksForStores = ({ branches }: Staff) => branches.length > 1;
export const roleOptions = ({ roles }: Staff) => roles.map(({ code, name, description }) => ({ value: code, label: name, description }));

/** No chosen store means all of them, for people who may give that. */
export function storesOf(chosen: string[], { branches, allBranches }: Staff): Stores {
  if (chosen.length) return chosen;
  return allBranches ? null : branches.map(({ id }) => id);
}

export const storesText = (branchIds: Stores, { branches }: Staff) =>
  branchIds ? branchIds.map((id) => branches.find((branch) => branch.id === id)?.name ?? 'Another store').join(', ') : 'All stores';

/** Props of the field for the stores. */
export const storesField = ({ branches, allBranches }: Staff) => ({
  label: 'Stores', options: branches.map(({ id, name }) => ({ value: id, label: name })), placeholder: allBranches ? 'All stores' : 'All of your stores',
});
