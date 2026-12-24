# Mock API Data (`src/mocks/`)

Used only when `VITE_API_MOCK=true` or `VITE_API_URL` is empty. Set `VITE_API_URL=http://localhost:3000/v1` and `VITE_API_MOCK=false` to connect to the live NestJS API and delete `src/mocks/` once all backend modules are live.

| File | Endpoints Answered | Key Fields | Purpose |
| --- | --- | --- | --- |
| `data/auth-me.json` | `GET /me`, `POST /auth/*` | `id`, `name`, `email`, `role` | Current signed-in user identity |
| `data/me-tenants.json` | `GET /me/tenants`, `POST /invitations/accept`, `POST /auth/select-tenant` | `tenants`, `pendingInvitations` | Provisioned businesses assigned to the user and pending invites |
| `data/tenant-onboarding.json` | `GET /tenant/onboarding`, `PATCH /tenant/onboarding`, `PUT /tenant/modules/:code` | `currentStep`, `completedSteps`, `businessDetails`, `currencyTax`, `branch`, `modules`, `catalog`, `openingStock`, `emailSender`, `staffInvites` | Saved 8-step shop onboarding wizard state |
