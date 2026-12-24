export const PLAN_CODES = ['free', 'standard', 'professional', 'premium'] as const;
export type PlanCode = (typeof PLAN_CODES)[number];
export type BillingCycle = 'monthly' | 'yearly';

export const INDIAN_STATES = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
].map((state) => ({ value: state, label: state }));

export const INDUSTRY_OPTIONS = [
  { value: 'grocery', label: 'Grocery & Mini Mart' },
  { value: 'bakery', label: 'Bakery & Sweet Shop' },
  { value: 'clothing', label: 'Clothing & Fashion' },
  { value: 'electronics', label: 'Electronics & Mobile' },
  { value: 'restaurant', label: 'Restaurant & Cafe' },
  { value: 'pharmacy', label: 'Medical & Wellness' },
  { value: 'hardware', label: 'Hardware & Home Goods' },
  { value: 'general', label: 'General Retail' },
];

export const BUSINESS_TYPES_BY_VERTICAL = {
  retail: [
    { value: 'grocery', label: 'Grocery & Departmental Store' },
    { value: 'bakery', label: 'Bakery & Sweet Shop' },
    { value: 'clothing', label: 'Apparel, Footwear & Fashion' },
    { value: 'electronics', label: 'Electronics, Mobile & Appliances' },
    { value: 'hardware', label: 'Hardware, Stationery & Gifts' },
    { value: 'pharmacy', label: 'Medical Retail (Compliance Gated)' },
    { value: 'general', label: 'General Retail Store' },
  ],
  restaurant: [
    { value: 'restaurant', label: 'Fine Dining & Family Restaurant' },
    { value: 'cafe', label: 'Cafe, Coffee Shop & Juice Bar' },
    { value: 'qsr', label: 'Quick Service & Takeaway (QSR)' },
    { value: 'bakery', label: 'Bakery Cafe & Dessert Parlor' },
  ],
} as const;

const monthName = (month: number) => new Date(2000, month, 1).toLocaleString('en', { month: 'long' });
/** The value is the first month, 1 to 12. */
export const FISCAL_YEARS = Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: `${monthName(i)} - ${monthName(i + 11)}` }));
