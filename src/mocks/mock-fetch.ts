import authMeData from './data/auth-me.json';
import meTenantsData from './data/me-tenants.json';
import onboardingData from './data/tenant-onboarding.json';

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

let signedOut = false;
let currentUser = { ...authMeData };
let memberships: MockTenantRecord[] = structuredClone(meTenantsData.tenants);
let invitations = structuredClone(meTenantsData.pendingInvitations);
let onboardingState = structuredClone(onboardingData);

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
  const path = url.pathname.replace(/^\/v1/, '');
  const method = (init?.method ?? 'GET').toUpperCase();
  const body = readJson(init);

  if (path === '/organization/auth/login' && method === 'POST') {
    signedOut = false;
    if (typeof body.email === 'string' && body.email) currentUser = { ...currentUser, email: body.email };
    return json({ accessToken: 'mock-access-token' });
  }
  if (path === '/organization/auth/refresh' && method === 'POST') {
    return signedOut
      ? json({ error: { code: 'UNAUTHENTICATED', message: 'Signed out' } }, 401)
      : json({ accessToken: 'mock-access-token' });
  }
  if (path === '/organization/auth/logout' && method === 'POST') {
    signedOut = true;
    return json({ ok: true });
  }
  if ((path === '/organization/auth/forgot-password' || path === '/organization/auth/reset-password') && method === 'POST') {
    return json({ ok: true });
  }
  if (path === '/organization/account' && method === 'GET') {
    return json(currentUser);
  }

  if (path === '/organizations' && method === 'GET') {
    return json({ tenants: memberships, pendingInvitations: invitations });
  }
  if (path === '/auth/select-tenant' && method === 'POST') {
    const found = memberships.find((m) => m.tenantId === body.tenantId);
    if (!found) return json({ error: { code: 'NOT_FOUND', message: 'Business not found' } }, 404);
    onboardingState = {
      ...onboardingState,
      tenantId: found.tenantId,
      tenantName: found.name,
      businessType: found.businessType,
      completed: found.onboardingCompleted,
      currentStep: found.onboardingStep || 1,
    };
    return json({ accessToken: `mock-tenant-${found.tenantId}`, tenant: found });
  }
  if (path === '/invitations/accept' && method === 'POST') {
    const token = typeof body.token === 'string' ? body.token : '';
    const invite = invitations.find((i) => i.token === token || i.id === token);
    const tenantName = invite?.tenantName ?? 'Provisioned Demo Store';
    if (invite) {
      invitations = invitations.filter((i) => i.id !== invite.id);
    }
    if (typeof body.name === 'string' && body.name.trim()) {
      currentUser = { ...currentUser, name: body.name.trim() };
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
    memberships = [joined, ...memberships];
    return json({ tenant: joined });
  }

  if (path === '/tenant/onboarding' && method === 'GET') return json(onboardingState);
  if (path === '/tenant/onboarding' && method === 'PATCH') {
    onboardingState = { ...onboardingState, ...body } as typeof onboardingState;
    memberships = memberships.map((m) =>
      m.tenantId === onboardingState.tenantId
        ? { ...m, onboardingCompleted: onboardingState.completed, onboardingStep: onboardingState.currentStep }
        : m,
    );
    return json(onboardingState);
  }
  const modMatch = path.match(/^\/tenant\/modules\/([^/]+)$/);
  if (modMatch && method === 'PUT') {
    onboardingState = {
      ...onboardingState,
      modules: onboardingState.modules.map((mod) =>
        mod.code === modMatch[1] ? { ...mod, enabled: Boolean(body.enabled) } : mod,
      ),
    };
    return json({ ok: true });
  }
  if (path === '/tenant/email/test' && method === 'POST') return json({ sent: true });
  if (path === '/staff/invitations' && method === 'POST') {
    return json({ sentCount: Array.isArray(body.invites) ? body.invites.length : 1 });
  }

  console.warn(`[mockFetch] Unhandled ${method} ${path}`);
  return json({ error: { code: 'NOT_FOUND', message: `No mock handler for ${method} ${path}` } }, 404);
}
