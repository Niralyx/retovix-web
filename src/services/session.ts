// The access token stays in memory: scripts on the page cannot read it from
// storage, and a reload restores it with the httpOnly refresh cookie.
let token: string | null = null;

/** The open business. Per tab, so two tabs can use two businesses; the server checks it every time. */
export interface OpenBusiness {
  id: string;
  slug: string;
}
const BUSINESS = 'retovix.business';

const listeners = new Set<() => void>();
// scan-ok: one channel for the whole life of the app
const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('session');

function setBusiness(business: OpenBusiness | null) {
  if (business) sessionStorage.setItem(BUSINESS, JSON.stringify({ id: business.id, slug: business.slug }));
  else sessionStorage.removeItem(BUSINESS);
}

const end = () => {
  token = null;
  setBusiness(null);
  listeners.forEach((run) => run());
};
if (channel) channel.onmessage = (event) => event.data === 'end' && end();

export const session = {
  getToken: () => token,
  setToken: (next: string | null) => {
    token = next;
  },
  getBusiness: (): OpenBusiness | null => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(BUSINESS) ?? 'null') as OpenBusiness | null;
      return saved?.id && saved.slug ? saved : null;
    } catch {
      return null;
    }
  },
  setBusiness,
  /** Ends the session here and in other tabs. */
  end: () => {
    end();
    channel?.postMessage('end');
  },
  onEnd: (run: () => void) => {
    listeners.add(run);
    return () => {
      listeners.delete(run);
    };
  },
};
