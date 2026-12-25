import type { ReactNode } from 'react';

interface FormBodyProps {
  children: ReactNode;
  /** What the form makes, such as the tile of an item. Phones show only the form. */
  preview?: ReactNode;
}

/** The sections of a full-page form, and what they make beside them. Below it comes the `FormFooter`. */
export function FormBody({ children, preview }: FormBodyProps) {
  return (
    <div className="flex flex-1">
      <div className="@container min-w-0 flex-1 px-4 pb-6 md:px-6"><div className="max-w-4xl divide-y divide-line">{children}</div></div>
      {preview && (
        <aside aria-label="Preview" className="hidden w-80 shrink-0 border-s border-line bg-counter lg:block xl:w-96">
          <div className="sticky top-header flex flex-col gap-6 p-6">{preview}</div>
        </aside>
      )}
    </div>
  );
}

/** One picture of the preview, with its name above it. */
export const Preview = ({ title, children }: { title: string; children: ReactNode }) => (
  <div>
    <p className="mb-2 text-xs font-medium text-muted">{title}</p>
    {children}
  </div>
);
