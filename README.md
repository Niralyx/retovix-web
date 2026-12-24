<div align="center">

# 🛒 Retovix Web

**Multi-Tenant Retail, POS, Inventory, Purchasing & Branch Application built with React 19, TypeScript, Vite 8, Tailwind CSS v4, React Hook Form, and TanStack Query (Red & Black Theme).**

<p>
  <img src="https://img.shields.io/badge/React-19.3-DC2626?style=for-the-badge&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-6.0-09090B?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-DC2626?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Vite-8.4-09090B?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/TanStack_Query-v5-DC2626?style=for-the-badge&logo=reactquery&logoColor=white" alt="TanStack Query" />
</p>

<p>
  <a href="#-whats-built--roadmap">Status &amp; Features</a> •
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-project-structure">Project Structure</a> •
  <a href="#-retovix-ecosystem">Retovix Ecosystem</a>
</p>

</div>

---

## ✨ What's Built & Roadmap

| Area | Status | Details |
| :--- | :--- | :--- |
| **Design System & Shared UI** | **Built** | Red & Black (`#dc2626` / `#09090b`) accessible UI library (`src/components/ui/`): custom `Dropdown`/`Combobox`/`MultiDropdown`/`TreeSelect`, `DatePicker`/`DateRangePicker`/`TimePicker`, `CurrencyInput`/`PercentInput`, `PhoneInput`/`AddressFields`, `FileUpload`/`ImageUpload`/`SignaturePad`, `Dialog`/`Modal`/`Drawer`, `Toaster`, `EmptyState`/`ErrorState`/`OfflineBanner`/`ErrorBoundary`, and skeletons. |
| **AppShell & Layouts** | **Built** | Responsive `AppShell` (360 px mobile drawer + collapsible desktop sidebar), `Navbar`, `PageHeader`, `AuthLayout`, `NotFoundPage`, `ForbiddenPage`, and `RouteErrorPage`. |
| **Auth Pages UI** | **Built (Wire to API)** | `LoginPage`, `RegisterPage`, `VerifyEmailPage`, `ForgotPasswordPage`, `ResetPasswordPage`, `AuthProvider`, `ProtectedRoute`, `GuestRoute`, and `CanAccess`. *(Next step: unwrap `{ data, meta }` envelope and align paths/payloads to `retovix-api` `/v1/me` and `/v1/auth/resend-otp`).* |
| **Shop & POS Modules (M2–M6)** | **Planned** | Business selector, 8-step onboarding wizard, branches (with per-branch business type & modules), roles & staff invites, catalog/variants/weighed items, branch stock & transfers, suppliers/POs/GRNs, POS register & checkout, customers, returns, expenses, reports, and tenant SMTP settings. |

---

## 🛠️ Quick Start

> **Prerequisites:** Node.js `20.19+` and npm `10+`.

```bash
# Clone the repository
git clone https://github.com/Niralyx/retovix-web.git
cd retovix-web

# Install dependencies
npm install

# Configure environment (.env.example -> .env)
cp .env.example .env

# Start development server (default port 5173)
npm run dev
```

| Script | Purpose |
| :--- | :--- |
| `npm run dev` | Start Vite dev server (`http://localhost:5173`) |
| `npm run verify` | Run project verification checks (`typecheck`, `lint`, `test`, standards scan) |
| `npm run typecheck` | Run TypeScript type checker (`tsc --noEmit`) |
| `npm run lint` | Run ESLint with React Hooks & JSX a11y rules |
| `npm test` | Run Vitest + Testing Library suite |
| `npm run build` | Type-check and build production bundle |

---

## 📁 Project Structure

```text
src/
├── app/
│   ├── layouts/         # AppLayout, AppShell, AuthLayout
│   ├── pages/           # HomePage, StatusPages (404, 403, RouteErrorPage)
│   ├── providers/       # AppProviders (QueryClient, Auth, Confirm, Toaster)
│   └── router/          # Lazy-loaded appRoutes, authRoutes, GuestRoute, ProtectedRoute
├── components/
│   ├── form/            # Form, FormField, FormSection, FormActions, RepeatableFields
│   ├── layout/          # AppLogo, Navbar, Sidebar, PageContainer, PageHeader
│   ├── shared/          # ConfirmProvider, ErrorBoundary, EmptyState, ErrorState, OfflineBanner
│   └── ui/              # Complete accessible fields, buttons, overlays, loaders & skeletons
├── config/              # app.config, env, navigation, permissions, routes
├── constants/           # countries, field-text, ui-text
├── features/auth/       # Auth UI pages, AuthProvider, guards, auth/account services & tests
├── hooks/               # useDisclosure, useDebouncedCallback, useOnlineStatus, etc.
├── lib/                 # cn, lazy, locations, phone, query-client
└── services/            # api-client, api-error, api, session
```

---

## 🧩 Retovix Ecosystem

| Project | Role | Repository |
| :--- | :--- | :--- |
| **Retovix Web** | Multi-tenant shop, POS, inventory, purchasing & branch application | [Niralyx/retovix-web](https://github.com/Niralyx/retovix-web) |
| **Retovix Admin** | Platform Owner Console for tenant lifecycle, reports & operations | [Niralyx/retovix-admin](https://github.com/Niralyx/retovix-admin) |
| **Retovix API & Worker** | NestJS + Mongoose multi-tenant backend & MongoDB job worker | [Niralyx/retovix-api](https://github.com/Niralyx/retovix-api) |
| **Retovix Project Flow** | Interactive architecture blueprint, flow diagrams, UI inventory & user guide | [Niralyx/retovix-project-flow](https://github.com/Niralyx/retovix-project-flow) |

---

<div align="center">

Built by [Niralyx](https://github.com/Niralyx) — React 19, TypeScript & Tailwind CSS v4

</div>
