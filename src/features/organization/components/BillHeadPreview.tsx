import { Preview } from '@/components/form';
import { Slip, SlipHead, SlipPart, SlipRow } from '@/components/shared/receipt';
import type { GstSettings } from '@/features/taxes/services/taxes.service';
import type { BusinessProfile } from '../types/organization.types';
import { addressLines } from '../utils/format';

type Shop = Pick<BusinessProfile, 'businessName' | 'phone' | 'street' | 'line2' | 'city' | 'state' | 'postalCode'>;
type Gst = Pick<GstSettings, 'registered' | 'gstin' | 'legalName' | 'tradeName'> & { registrationType: string | null };

/** The first lines of every bill. The API writes the same ones when a bill is saved. */
export function BillHeadPreview({ shop, gst }: { shop: Shop | undefined; gst: Gst | undefined }) {
  const registered = gst?.registered ? gst : undefined;
  return (
    <Preview title="The top of your bills">
      <Slip>
        <SlipHead
          seller={{
            name: registered?.tradeName.trim() || shop?.businessName.trim() || 'Name of your shop', legalName: registered?.legalName.trim() ?? '',
            address: shop ? addressLines(shop) : [], phone: shop?.phone ?? '', taxNumber: registered?.gstin.trim().toUpperCase() ?? '',
          }}
        />
        <p className="mt-3 border-y border-dashed border-control-line py-1.5 text-center font-semibold">{!registered ? 'Invoice' : registered.registrationType === 'composition' ? 'Bill of Supply' : 'Tax Invoice'}</p>
        <div aria-hidden className="mt-4 flex flex-col gap-2.5">{['w-3/4', 'w-full', 'w-2/3'].map((width) => <span key={width} className={`h-2 rounded-md bg-subtle ${width}`} />)}</div>
        <SlipPart><SlipRow name="Total" value="" strong /></SlipPart>
      </Slip>
    </Preview>
  );
}
