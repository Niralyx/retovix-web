import { EXPENSES, INCOME } from '../data/kinds';
import { RecordKindContext } from '../hooks/useRecordKind';
import { CategoriesPage } from './CategoriesPage';
import { RecordsPage } from './RecordsPage';

export const ExpensesPage = () => <RecordKindContext value={EXPENSES}><RecordsPage /></RecordKindContext>;
export const IncomePage = () => <RecordKindContext value={INCOME}><RecordsPage /></RecordKindContext>;
export const ExpenseCategoriesPage = () => <RecordKindContext value={EXPENSES}><CategoriesPage /></RecordKindContext>;
export const IncomeCategoriesPage = () => <RecordKindContext value={INCOME}><CategoriesPage /></RecordKindContext>;
