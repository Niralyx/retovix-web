/** What items refer to. The `id` is also the end of the page's address. */
export const SETUP_LISTS = [
  { id: 'categories', title: 'Categories', noun: 'Category', example: 'Snacks', hint: 'Groups of items, such as Snacks or Drinks.' },
  { id: 'units', title: 'Units', noun: 'Unit', example: 'Dozen', hint: 'How items are counted or weighed when you sell them.' },
  { id: 'brands', title: 'Brands', noun: 'Brand', example: 'Good Harvest', hint: 'The name on the product.' },
  { id: 'manufacturers', title: 'Manufacturers', noun: 'Manufacturer', example: 'Good Harvest Foods Ltd', hint: 'The company that makes the product.' },
] as const;
export type SetupList = (typeof SETUP_LISTS)[number];
