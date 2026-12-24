import meTenantsData from './data/me-tenants.json';
import { mockImports } from './imports';

interface MockTenantRecord {
  id: string;
  tenantId: string;
  name: string;
  slug: string;
  businessType: string;
  businessTypeLabel: string;
  status: string;
  role: string;
  branchesCount: number;
  currency: string;
  onboardingCompleted: boolean;
  onboardingStep: number;
}

let invitations = structuredClone(meTenantsData.pendingInvitations);

function wait(ms: number, signal?: AbortSignal | null) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    }, { once: true });
  });
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify({ data }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function readJson(init?: RequestInit): Record<string, unknown> {
  if (typeof init?.body !== 'string') return {};
  try {
    return JSON.parse(init.body) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export async function mockFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  await wait(240, init?.signal);
  const url = new URL(typeof input === 'string' ? input : input.toString(), 'http://localhost');
  const path = url.pathname;
  const method = (init?.method ?? 'GET').toUpperCase();
  const body = readJson(init);

  if (path.startsWith('/tenant/imports')) {
    const answer = await mockImports(method, path.slice('/tenant/imports'.length), url.searchParams, init?.body instanceof FormData ? init.body : body);
    if (answer) return json(answer);
    return new Response(JSON.stringify({ message: 'This import could not be found.' }), { status: 404, headers: { 'Content-Type': 'application/json' } });
  }

  if (path === '/invitations/accept' && method === 'POST') {
    const token = typeof body.token === 'string' ? body.token : '';
    const invite = invitations.find((i) => i.token === token || i.id === token);
    const tenantName = invite?.tenantName ?? 'Provisioned Demo Store';
    if (invite) {
      invitations = invitations.filter((i) => i.id !== invite.id);
    }
    const joined: MockTenantRecord = {
      id: `mem_${Date.now()}`,
      tenantId: invite ? `ten_${invite.id}` : `ten_invited_${Date.now().toString(36)}`,
      name: tenantName,
      slug: tenantName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      businessType: 'grocery',
      businessTypeLabel: 'Grocery & Mini Mart',
      status: 'active',
      role: invite?.role ?? 'Owner',
      branchesCount: 1,
      currency: 'INR',
      onboardingCompleted: false,
      onboardingStep: 1,
    };
    return json({ tenant: joined });
  }

  console.warn(`[mockFetch] Unhandled ${method} ${path}`);
  return json({ error: { code: 'NOT_FOUND', message: `No mock handler for ${method} ${path}` } }, 404);
}
