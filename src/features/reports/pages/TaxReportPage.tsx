import { useMoney } from '@/features/onboarding';
import { formatQuantity } from '@/features/sales';
import { ReportFrame } from '../components/ReportFrame';
import { ReportAnswer, ReportTable, type ReportColumn } from '../components/ReportTable';
import { useReportFilter } from '../hooks/useReportFilter';
import { useTaxReport } from '../hooks/useReports';
import type { TaxReport, TaxSum } from '../services/reports.service';
import { daysText } from '../utils/presets';

const rateOf = ({ name, ratePercent }: { name?: string; ratePercent: number }) => (ratePercent ? [name, `${ratePercent}%`].filter(Boolean).join(' · ') : 'No tax');

/** Tax for the return: by rate, and in India by HSN code. */
export function TaxReportPage() {
  const filter = useReportFilter();
  const report = useTaxReport(filter.query);
  const { currency, format } = useMoney();
  const india = currency === 'INR';
  const headings = ['Taxable amount', ...(india ? ['CGST', 'SGST'] : []), 'Tax'];
  const cells = ({ taxable, cgst, sgst, tax }: TaxSum) => [taxable, ...(india ? [cgst, sgst] : []), tax];
  const sums = <T extends TaxSum>(): ReportColumn<T>[] => headings.map((title, i) => ({ title, number: true, ...(title.endsWith('GST') && { from: 'md' as const }), cell: (row) => format(cells(row)[i] ?? 0) }));
  const rowsOf = ({ totals, rates, hsn, rounding }: TaxReport) => [
    ['Rate', ...headings], ...rates.map((one) => [rateOf(one), ...cells(one)]), ['Total', ...cells(totals)], ['Round off', rounding],
    ...(india ? [[], ['HSN code', 'Rate %', 'Quantity', 'Unit', ...headings], ...hsn.map((one) => [one.hsnCode, one.ratePercent, one.quantity, one.unit, ...cells(one)])] : []),
  ];
  return (
    <ReportFrame title="Tax Report" fileName="tax" filter={filter} report={report} isEmpty={({ rates }) => rates.length === 0} rows={rowsOf}>
      {({ totals, rounding, rates, hsn }, query) => (
        <>
          <ReportAnswer
            value={format(totals.tax)} text={`Tax ${daysText(query)}`}
            facts={[{ label: 'Taxable amount', value: format(totals.taxable) }, { label: 'Round off', value: format(rounding) }, { label: 'Sales after returns', value: format(totals.taxable + totals.tax + rounding) }]}
          />
          <ReportTable title="By rate" hint="After discounts and returns, without cancelled bills." rows={rates} keyOf={rateOf} columns={[{ title: 'Rate', cell: rateOf }, ...sums<TaxReport['rates'][number]>()]} total={['Total', ...cells(totals).map(format)]} />
          {india && (
            <ReportTable
              title="By HSN code" rows={hsn} keyOf={({ hsnCode, unit, ratePercent }) => `${hsnCode}|${unit}|${ratePercent}`}
              columns={[
                { title: 'HSN code', cell: ({ hsnCode, ratePercent }) => <>{hsnCode || <span className="text-muted">No code</span>}<p className="mt-0.5 text-xs text-muted">{rateOf({ ratePercent })}</p></> },
                { title: 'Quantity', number: true, from: 'md', cell: ({ quantity, unit }) => `${formatQuantity(quantity)} ${unit}`.trim() },
                ...sums<TaxReport['hsn'][number]>(),
              ]}
            />
          )}
        </>
      )}
    </ReportFrame>
  );
}
