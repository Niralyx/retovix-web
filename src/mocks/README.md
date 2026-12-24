# Sample data (`src/mocks/`)

`VITE_API_MOCK=true` answers only the endpoints that the API does not have yet (`NOT_BUILT` in
`src/services/api.ts`). Sign-up, sign-in, organizations and plans always use the real API.

| File | Endpoints answered |
| --- | --- |
| `data/me-tenants.json` | `POST /invitations/accept`; `POST /auth/select-tenant` also accepts real organizations |
| `data/tenant-onboarding.json` | `GET`, `PATCH /tenant/onboarding`, `PUT /tenant/modules/:code` |
