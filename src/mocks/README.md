# Sample data (`src/mocks/`)

`VITE_API_MOCK=true` answers only the endpoints that the API does not have yet (`NOT_BUILT` in
`src/services/api.ts`). Everything else always uses the real API.

| File | Endpoints answered |
| --- | --- |
| `data/me-tenants.json` | `POST /invitations/accept` |
| none | `POST /tenant/email/test` and `POST /staff/invitations` answer "sent", but nothing is sent |
| `imports.ts` | Everything under `/tenant/imports`. It starts empty and keeps only what this tab imported (session storage, per business). Nothing reaches the shop |
