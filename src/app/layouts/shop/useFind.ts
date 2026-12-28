import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { generatePath } from 'react-router-dom';
import { filterNav } from '@/components/layout/navigation';
import { APP_NAV, pagesOf } from '@/config/navigation';
import { ROUTES } from '@/config/routes';
import { usePermission } from '@/features/auth';
import { customersService } from '@/features/customers/services/customers.service';
import { itemsService } from '@/features/inventory/services/items.service';
import { useMoney } from '@/features/onboarding';
import { useRegisters } from '@/features/registers';
import { salesService } from '@/features/sales/services/sales.service';

export interface Found {
  group: 'Do' | 'Go to' | 'Items' | 'Customers' | 'Bills';
  label: string;
  detail?: string | undefined;
  to: string;
}
const MOST = 5;

/** Pages and actions at once, and from two letters on also items, customers and bills of the shop. */
export function useFind(typed: string, search: string) {
  const { can } = usePermission();
  const { format } = useMoney();
  const registers = useRegisters(can('pos.use')).data?.registers ?? [];
  const records = useQuery({
    queryKey: ['find', search],
    enabled: search.length > 1,
    placeholderData: keepPreviousData,
    staleTime: 0,
    queryFn: async ({ signal }) => {
      const [items, customers, bills] = await Promise.all([
        can('item.view') ? itemsService.list({ search, status: 'active', page: 1 }, signal) : null,
        can('customer.view') ? customersService.list({ search, page: 1 }, signal) : null,
        can('sale.view') ? salesService.list({ search, page: 1 }, signal) : null,
      ]);
      return { items: items?.items.slice(0, MOST) ?? [], customers: customers?.items.slice(0, MOST) ?? [], bills: bills?.items.slice(0, MOST) ?? [] };
    },
  });

  const pages = pagesOf(filterNav(APP_NAV, can).flatMap(({ items }) => items));
  const places: Found[] = [
    ...registers.flatMap(({ name, session }): Found[] => (session ? [{ group: 'Do', label: `Close register ${name}`, detail: 'Count the cash', to: generatePath(ROUTES.session, { sessionId: session.id }) }] : [])),
    ...pages.flatMap(({ add }): Found[] => (add ? [{ group: 'Do', label: add.label, to: add.to }] : [])),
    ...(can('item.manage') ? [{ group: 'Do', label: 'Import items', to: ROUTES.importItems } as const] : []),
    ...(can('customer.manage') ? [{ group: 'Do', label: 'Import customers', to: ROUTES.importCustomers } as const] : []),
    ...pages.map(({ label, to = ROUTES.home }): Found => ({ group: 'Go to', label, to })),
    { group: 'Go to', label: 'My profile', to: ROUTES.profile },
    { group: 'Go to', label: 'My organizations', to: ROUTES.organizations },
  ];
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean);
  const data = search.length > 1 && typed ? records.data : undefined;
  const found: Found[] = [
    ...places.filter(({ label }) => words.every((word) => label.toLowerCase().includes(word))),
    ...(data?.items ?? []).map(({ id, name, sku, sellingPrice }): Found => ({ group: 'Items', label: name, detail: [sku, sellingPrice !== null && format(sellingPrice)].filter(Boolean).join(' · '), to: `${ROUTES.items}?item=${id}` })),
    ...(data?.customers ?? []).map(({ id, name, phone }): Found => ({ group: 'Customers', label: name, detail: phone, to: generatePath(ROUTES.customer, { customerId: id }) })),
    ...(data?.bills ?? []).map(({ id, number, customer, total }): Found => ({ group: 'Bills', label: number, detail: [customer, format(total)].filter(Boolean).join(' · '), to: generatePath(ROUTES.invoice, { saleId: id }) })),
  ];
  /** The letters typed last are not searched yet. */
  const waiting = typed.length > 1 && (typed !== search || records.isFetching);
  return { found, waiting, failed: Boolean(records.error) && typed.length > 1, retry: () => void records.refetch() };
}
