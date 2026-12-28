import { parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/min';
import { ROUTES } from '@/config/routes';
import type { ImportConfig, ImportModule } from '@/features/import';
import { gstinRule } from '@/features/organization/utils/rules';

export const CUSTOMER_IMPORT: ImportModule = {
  id: 'customers', name: 'Customers', noun: 'customer',
  paths: { list: ROUTES.customers, start: ROUTES.importCustomers, history: ROUTES.customerImportHistory, result: ROUTES.customerImport },
};

const verdict = (result: true | string) => (result === true ? undefined : result);

/** Numbers without a country code belong to the country of the shop. */
export function customerImport(country: string): ImportConfig {
  const india = country === 'IN';
  // Files of other programs put a quote before a plus, so that a spreadsheet does not calculate it.
  const phoneOf = (text: string) => {
    const phone = parsePhoneNumberFromString(text.replace(/^'/, ''), country as CountryCode);
    return phone?.isValid() ? phone.number : undefined;
  };
  return {
    module: CUSTOMER_IMPORT, matchKey: 'phone',
    tips: [
      'A customer is found again by the phone number. Rows without a number are always added as new.',
      ...(india ? ['Indian numbers need no +91: 98401 12233 is enough.'] : ['Numbers without a country code are read as numbers of your own country.']),
    ],
    sections: [{
      title: 'Customer Details',
      fields: [
        { key: 'name', label: 'Customer Name', required: true, maxLength: 100, aliases: ['Name', 'Customer', 'Display Name', 'Full Name', 'Contact Name', 'Company Name', 'Party Name'], sample: 'Meena Stores' },
        {
          key: 'phone', label: 'Phone', unique: true, aliases: ['Phone Number', 'Mobile', 'Mobile Number', 'Mobile No', 'Phone No', 'Contact Number', 'WhatsApp'], sample: india ? '98401 12233' : '',
          read: (text) => phoneOf(text) ?? text, validate: (value) => (phoneOf(String(value)) ? undefined : `Phone: "${String(value)}" is not a valid number`),
        },
        {
          key: 'taxNumber', label: india ? 'GSTIN' : 'Tax Number', maxLength: 30, aliases: ['GSTIN', 'GST Number', 'GST No', 'Tax Number', 'GSTIN / tax number', 'GST Identification Number (GSTIN)', 'VAT Number'],
          read: (text) => text.toUpperCase(), ...(india && { validate: (value) => verdict(gstinRule(String(value))), sample: '33AABCM1429B1ZS' }),
        },
        { key: 'address', label: 'Address', maxLength: 200, aliases: ['Billing Address', 'Full Address', 'Street Address'], sample: india ? '12 Bazaar Street, Madurai' : '12 Main Street' },
      ],
    }],
  };
}
