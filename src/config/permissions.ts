/** The names the server uses. It sends the ones that the signed-in person has in the open business. */
export type Permission =
  | 'business.manage' | 'staff.manage' | 'item.view' | 'item.manage' | 'cost.view' | 'stock.view' | 'stock.manage' | 'register.manage' | 'pos.use' | 'sale.discount' | 'sale.view' | 'sale.return' | 'sale.cancel' | 'customer.view' | 'customer.add' | 'customer.manage' | 'report.view' | 'expense.add' | 'expense.approve' | 'income.add' | 'income.approve' | 'account.manage';
