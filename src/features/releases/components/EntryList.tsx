import type { Release } from '../services/releases.service';
import { CATEGORIES } from '../utils/release-text';

/** The changes of a version under their headings. Empty kinds are left out. */
export function EntryList({ entries, level: Heading = 'h2' }: { entries: Release['entries']; level?: 'h2' | 'h3' }) {
  return (
    <div className="flex flex-col gap-6">
      {CATEGORIES.map(({ id, title }) => {
        const changes = entries.filter(({ category }) => category === id);
        return changes.length > 0 && (
          <section key={id} className={id === 'breaking' ? 'rounded-md border border-warning p-4' : undefined}>
            <Heading className="text-sm font-semibold">{title}</Heading>
            <TextList texts={changes.map(({ text }) => text)} />
          </section>
        );
      })}
    </div>
  );
}

export const TextList = ({ texts }: { texts: string[] }) => (
  <ul className="mt-2 flex list-disc flex-col gap-1.5 ps-5 text-sm marker:text-muted">
    {texts.map((text) => <li key={text} className="break-words">{text}</li>)}
  </ul>
);
