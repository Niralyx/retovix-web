import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query';
import { accountReportsService, type Days } from '../services/account-reports.service';

// Bills are made all the time, so a page that is opened again asks again. The key belongs to the accounts: what changes them changes this too.
const fresh = { staleTime: 0, placeholderData: keepPreviousData };

/** Null: it is not known yet which one. */
export const useStatement = (accountId: string | null, query: (Days & { page: number }) | null) =>
  useQuery({ queryKey: ['accounts', 'statement', accountId, query], queryFn: accountId && query ? ({ signal }) => accountReportsService.statement(accountId, query, signal) : skipToken, ...fresh });

export const useTrialBalance = (date: string | null) => useQuery({ queryKey: ['accounts', 'trial-balance', date], queryFn: date ? ({ signal }) => accountReportsService.trialBalance(date, signal) : skipToken, ...fresh });

export const useBalanceSheet = (date: string | null) => useQuery({ queryKey: ['accounts', 'balance-sheet', date], queryFn: date ? ({ signal }) => accountReportsService.balanceSheet(date, signal) : skipToken, ...fresh });

export const useCashFlow = (days: Days | null) => useQuery({ queryKey: ['accounts', 'cash-flow', days], queryFn: days ? ({ signal }) => accountReportsService.cashFlow(days, signal) : skipToken, ...fresh });
