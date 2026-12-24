import type { ImportCheck, ImportJob, ImportPage, ImportProblem, ImportRequest } from '@/features/import/types/import.types';
import { session } from '@/services/session';

// Stands in for the import endpoints until the API has them. It knows only what was imported in this tab.
interface Shop {
  /** Barcode by record key, for each module. */
  records: Record<string, Record<string, string>>;
  names: Record<string, string[]>;
  jobs: (ImportJob & { keys: string[]; startedAt: number })[];
}
const ROWS_PER_SECOND = 150;
const PAGE = 20;
const shops = new Map<string, Shop>();

function openShop(): { shop: Shop; save: () => void } {
  const name = `sample-imports:${session.getBusiness()?.id ?? ''}`;
  let shop = shops.get(name);
  if (!shop) {
    shop = JSON.parse(sessionStorage.getItem(name) ?? '{"records":{},"names":{},"jobs":[]}') as Shop;
    shops.set(name, shop);
  }
  const current = shop;
  return {
    shop: current,
    save: () => {
      try {
        sessionStorage.setItem(name, JSON.stringify(current));
      } catch {
        // Too large for the browser: then it is kept only until the page is loaded again.
      }
    },
  };
}

/** The import as it looks now: it needs some time, like the real one. */
function view({ keys: _keys, startedAt, ...job }: Shop['jobs'][number]): ImportJob {
  const processed = Math.floor(((Date.now() - startedAt) / 1000) * Math.min(ROWS_PER_SECOND, job.total / 2));
  return processed < job.total ? { ...job, status: 'running', processed, added: 0, updated: 0, skipped: 0, failed: 0, problems: [] } : job;
}

const has = (list: string[] = [], name: string) => list.some((other) => other.toLowerCase() === name.toLowerCase());

export async function mockImports(method: string, path: string, query: URLSearchParams, body: Record<string, unknown> | FormData): Promise<unknown> {
  const { shop, save } = openShop();
  if (method === 'POST' && path === '/check') {
    const { module, keys, names } = body as { module: string; keys: string[]; names: Record<string, string[]> };
    const newNames = Object.fromEntries(Object.entries(names).map(([field, list]) => [field, list.filter((name) => !has(shop.names[field], name))]));
    return { existing: keys.filter((key) => key in (shop.records[module] ?? {})), newNames } satisfies ImportCheck;
  }
  if (method === 'POST' && path === '' && body instanceof FormData) {
    const details = JSON.parse(body.get('details') as string) as Omit<ImportRequest, 'records'>;
    const sent = JSON.parse(await (body.get('records') as File).text()) as ImportRequest['records'];
    const job = run(shop, details, sent);
    shop.jobs.unshift(job);
    save();
    return view(job);
  }
  if (method === 'GET' && path === '') {
    const all = shop.jobs.filter(({ module }) => module === query.get('module'));
    const from = (Number(query.get('page') ?? 1) - 1) * PAGE;
    return { items: all.slice(from, from + PAGE).map(view), total: all.length } satisfies ImportPage;
  }
  const [, id, action] = path.split('/');
  const job = shop.jobs.find((one) => one.id === id);
  if (job && method === 'POST' && action === 'undo' && !job.undone) {
    for (const key of job.keys) delete shop.records[job.module]?.[key];
    job.undone = { at: new Date().toISOString(), removed: job.added, kept: 0 };
    save();
  }
  return job && view(job);
}

function run(shop: Shop, { matchKey, createNames, ...details }: Omit<ImportRequest, 'records'>, sent: ImportRequest['records']): Shop['jobs'][number] {
  const records = (shop.records[details.module] ??= {});
  const problems: ImportProblem[] = [];
  const keys: string[] = [];
  let added = 0;
  let updated = 0;
  for (const { row, values } of sent) {
    const name = String(values[matchKey] ?? '');
    const key = name.toLowerCase();
    const barcode = String(values.ean ?? '');
    const owner = barcode && Object.keys(records).find((other) => other !== key && records[other] === barcode);
    const exists = key !== '' && key in records;
    if (exists && details.duplicates === 'skip') problems.push({ row, kind: 'skipped', message: `${name} is already in Retovix`, values });
    else if (owner) problems.push({ row, kind: 'failed', message: `The barcode ${barcode} already belongs to ${owner.toUpperCase()}`, values });
    else {
      if (exists) updated++;
      else {
        added++;
        if (key) keys.push(key);
      }
      if (key) records[key] = barcode;
      for (const field of createNames) {
        const list = (shop.names[field] ??= []);
        const value = String(values[field] ?? '');
        if (value && !has(list, value)) list.push(value);
      }
    }
  }
  const failed = problems.filter(({ kind }) => kind === 'failed').length;
  return {
    ...details, id: crypto.randomUUID(), status: 'done', createdAt: new Date().toISOString(), createdBy: 'You', startedAt: Date.now(),
    total: sent.length, processed: sent.length, added, updated, skipped: problems.length - failed, failed, undone: null, problems, keys,
  };
}
