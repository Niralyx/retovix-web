import { useEffect, useMemo, useState } from 'react';
import type { BillCustomer, BillItem, Discount, HeldBill } from '../services/sales.service';

export interface BillLine {
  item: BillItem;
  /** Null while the field is empty. */
  quantity: number | null;
  discount: Discount | null;
}
export interface Bill {
  /** Sent with the payment: the server saves one bill for it, however often it is asked. */
  id: string;
  lines: BillLine[];
  discount: Discount | null;
  /** Null: a customer without a name. */
  customer: BillCustomer | null;
}

const emptyBill = (): Bill => ({ id: crypto.randomUUID(), lines: [], discount: null, customer: null });
const keyOf = (sessionId: string) => `retovix.bill.${sessionId}`;

function read(sessionId: string): Bill {
  try {
    const saved = JSON.parse(localStorage.getItem(keyOf(sessionId)) ?? 'null') as Bill | null;
    if (saved && Array.isArray(saved.lines) && typeof saved.id === 'string') return { ...emptyBill(), ...saved };
  } catch {
    // Not readable: start a new one.
  }
  return emptyBill();
}

/** The open bill of a register. It is kept in this browser, so a reload or a power cut does not lose it. */
export function useBill(sessionId: string) {
  const [bill, setBill] = useState(() => read(sessionId));
  useEffect(() => {
    try {
      if (bill.lines.length || bill.customer) localStorage.setItem(keyOf(sessionId), JSON.stringify(bill));
      else localStorage.removeItem(keyOf(sessionId));
    } catch {
      // Storage is full or blocked: the bill lives as long as the page.
    }
  }, [bill, sessionId]);

  const actions = useMemo(() => {
    const without = (old: Bill, variantId: string) => {
      const lines = old.lines.filter((line) => line.item.variantId !== variantId);
      return lines.length ? { ...old, lines } : { ...old, lines, discount: null };
    };
    const change = (variantId: string, changes: Partial<BillLine>) => setBill((old) => ({ ...old, lines: old.lines.map((line) => (line.item.variantId === variantId ? { ...line, ...changes } : line)) }));
    return {
      /** One more of it. */
      add: ({ variantId, name, sku, unit, decimals, price }: BillItem) => setBill((old) => {
        const there = old.lines.some((line) => line.item.variantId === variantId);
        const lines = there ? old.lines.map((line) => (line.item.variantId === variantId ? { ...line, quantity: Number(((line.quantity ?? 0) + 1).toFixed(3)) } : line))
          : [...old.lines, { item: { variantId, name, sku, unit, decimals, price }, quantity: 1, discount: null }];
        return { ...old, lines };
      }),
      setQuantity: (variantId: string, quantity: number | null) => change(variantId, { quantity }),
      setLineDiscount: (variantId: string, discount: Discount | null) => change(variantId, { discount }),
      setDiscount: (discount: Discount | null) => setBill((old) => ({ ...old, discount })),
      setCustomer: (customer: BillCustomer | null) => setBill((old) => ({ ...old, customer })),
      /** One less of it. The last one takes it off the bill. */
      less: (variantId: string) => setBill((old) => {
        const quantity = Number(((old.lines.find((line) => line.item.variantId === variantId)?.quantity ?? 0) - 1).toFixed(3));
        return quantity > 0 ? { ...old, lines: old.lines.map((line) => (line.item.variantId === variantId ? { ...line, quantity } : line)) } : without(old, variantId);
      }),
      remove: (variantId: string) => setBill((old) => without(old, variantId)),
      clear: () => setBill(emptyBill()),
      /** A held bill goes on, as a new one. */
      load: ({ lines, discount, customer }: HeldBill) => setBill({ ...emptyBill(), discount, customer, lines: lines.map(({ quantity, discount: own, ...item }) => ({ item, quantity, discount: own })) }),
    };
  }, []);
  return { bill, ...actions };
}
