import type { Transfer, TransferKind } from '../services/money-transfers.service';

export const KINDS: Record<TransferKind, string> = { transfer: 'Between accounts', owner_in: 'Owner puts in', owner_out: 'Owner takes out' };

/** "Cash · Counter 1" for the drawer of a register, "Owner" without an account. */
export function placeOf(transfer: Pick<Transfer, 'from' | 'to' | 'register' | 'registerSide'>, side: 'from' | 'to') {
  const name = transfer[side] || 'Owner';
  return transfer.registerSide === side ? `${name} · ${transfer.register}` : name;
}
