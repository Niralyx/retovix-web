import { useState } from 'react';

const keyOf = (sessionId: string) => `retovix.last-bill.${sessionId}`;

function read(sessionId: string) {
  try {
    return localStorage.getItem(keyOf(sessionId));
  } catch {
    return null;
  }
}

/** The ID of the bill that this browser made last on an open register. It outlives a reload. */
export function useLastBill(sessionId: string) {
  const [id, setId] = useState(() => read(sessionId));
  const keep = (saleId: string) => {
    setId(saleId);
    try {
      localStorage.setItem(keyOf(sessionId), saleId);
    } catch {
      // Storage is full or blocked: it is known as long as the page lives.
    }
  };
  return { id, keep };
}
