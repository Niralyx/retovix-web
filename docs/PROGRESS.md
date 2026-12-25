# Progress

[x] checked, [~] built and waiting for the developer's check, [ ] asked for, not built yet

- [~] 1. Setup: config, theme and packages
- [~] 2. Layout: sidebar, navbar and page frame
- [~] 3. Part: auth-pages (login, invite acceptance, forgot/reset password — admin-provisioned)
- [~] 4. Feature: onboarding (8-step shop setup wizard)
- [x] 5. Shop frame (replaced by the new look)
- [x] 6. Setup step 1: Business Profile in the settings (form, logo, settings menu)
- [x] 7. Setup step 2: taxes in the settings (tax rates, default tax, GST registration)
- [x] 9. Setup steps: the old wizard is gone; the checklist leads to normal pages (Store preferences and Invite users are new)
- [~] 8. Setup step 3: New Item saves with variants and pictures; Items list with search, filter, inactive and delete; the lists behind the dropdowns are saved. New Item and Edit Item share one form
- [x] 10. Common import (`src/features/import`: wizard, progress, result, history, undo) on the real API. Items use it, also with variants. How to add a module: `docs/15-import.md` of the project
- [~] 11. Setup step 4: stock adjustments (`src/features/stock`: list, new, detail with undo), opening stock through the common import, stock on hand in the Items list
- [~] 12. Setup step 6: POS registers and sessions (`src/features/registers`: add, open with cash, cash in and out, close with counted cash)
- [~] 13. Billing screen and invoices (`src/features/sales`: search and scan, discounts, cash, UPI, card and split payment, receipt, invoice list)
- [~] 14. Returns and refunds (`src/features/sales`: return from a bill, restock or damaged, refund, credit note, list)
- [~] 15. Staff and roles (`src/features/staff`: users, invitations by email, access per store, roles, joining by link). Menu, pages and buttons follow the permissions of the server (`usePermission`, `needs` in `app.routes.tsx`)
- [~] 16. Hold bills, cancel a bill, round the total (`src/features/sales`: F8 and Held Bills on the billing screen, Cancel Bill on an invoice, Billing preferences in the settings)
- [~] 17. Customers (`src/features/customers`: list, search, add, edit, delete, page with their bills; chosen on the billing screen with F7, printed on bill and credit note)
- [~] 18. Basic reports (`src/features/reports`: sales by day and payment method, best-selling items, tax by rate and HSN code; days, store and CSV download shared in `ReportFrame`)
- [~] 19. Version 1.0 cleanup: no unfinished menu entries, dashboard with real sales, My Profile (`src/features/auth`)
- [~] 20. Versions (`src/features/releases`: What's New, Version History, details, Upcoming Versions)
- [~] New look, part 1 (`docs/DESIGN.md`): colours, font, dark look, top bar, phone bar, Find or do, Today, Sell and Items
- [~] New look, part 2: invoices, returns, customers, registers, sessions and reports.
- [~] New look, part 3: forms, settings, staff, taxes, import, adjustments, sign-in, signup and shop setup
- [~] New look, part 4: owner console and public site, in their own projects.
- [~] New look, part 5: all three checked at 360, 768 and 1440 px, light and dark, for contrast, names, headings, placeholders and sideways scrolling
