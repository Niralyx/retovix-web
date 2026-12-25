import { Plus } from 'lucide-react';
import { useState } from 'react';
import { AsyncView } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { usePermission } from '@/features/auth';
import { useMoney } from '@/features/onboarding';
import { getErrorMessage } from '@/services/api-error';
import { useCustomers } from '../hooks/useCustomers';
import type { Customer } from '../services/customers.service';
import { CustomerDialog } from './CustomerDialog';

export type ChosenCustomer = Pick<Customer, 'id' | 'name' | 'phone'>;

/** What was typed goes on into the form: a number as the phone, words as the name. */
function startFrom(search: string, india: boolean) {
  const digits = search.replace(/[\s().-]/g, '');
  if (!/^\+?\d{4,}$/.test(digits)) return /\d{4}/.test(digits) ? {} : { name: search };
  if (digits.startsWith('+')) return { phone: digits };
  return india && digits.length === 10 ? { phone: `+91${digits}` } : {};
}

/** Choose who buys, or add someone new. */
export function CustomerPicker({ onChoose, onClose }: { onChoose: (customer: ChosenCustomer) => void; onClose: () => void }) {
  const canAdd = usePermission().can('customer.add');
  const india = useMoney().currency === 'INR';
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const customers = useCustomers({ search, page: 1 });
  const choose = ({ id, name, phone }: Customer) => {
    onChoose({ id, name, phone });
    onClose();
  };
  if (adding) return <CustomerDialog customer={null} start={startFrom(search, india)} onSaved={choose} onClose={onClose} />;
  return (
    <Modal open onClose={onClose} title="Choose a customer" fullScreenOnMobile>
      <div className="flex flex-col gap-3">
        <SearchInput label="Search customers" hideLabel placeholder="Name, phone or GSTIN" maxLength={100} defaultValue={search} onSearch={(text) => setSearch(text.trim())} />
        <AsyncView
          data={customers.data} isLoading={customers.isLoading} error={customers.error && getErrorMessage(customers.error)} onRetry={() => void customers.refetch()} isEmpty={({ total }) => total === 0}
          empty={<p className="rounded-md border border-line p-4 text-center text-sm text-muted">{search ? 'Nobody found.' : 'No customers yet.'}</p>}
        >
          {({ items, total }) => (
            <>
              <ul aria-busy={customers.isPlaceholderData} className="relative max-h-80 scrollbar-slim divide-y divide-line overflow-y-auto rounded-md border border-line">
                {items.map((customer) => (
                  <li key={customer.id}>
                    <button type="button" onClick={() => choose(customer)} className="flex w-full flex-col gap-0.5 px-3 py-2.5 text-start text-sm hover:bg-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus">
                      <span className="font-medium break-words">{customer.name}</span>
                      <span className="text-xs text-muted">{[customer.phone, customer.taxNumber].filter(Boolean).join(' · ') || 'No phone number'}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {total > items.length && <p className="text-xs text-muted">{total - items.length} more. Search to find them.</p>}
            </>
          )}
        </AsyncView>
        {canAdd && <Button variant="outline" leftIcon={Plus} onClick={() => setAdding(true)}>New Customer</Button>}
      </div>
    </Modal>
  );
}
