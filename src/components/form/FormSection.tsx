import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface FormSectionProps {
  title?: string;
  /** Instead of a title: a checkbox or switch that turns the section on. */
  toggle?: ReactNode;
  description?: string;
  children?: ReactNode;
  className?: string;
}

/** A field over the whole width of a section. */
export const fullRow = '@xl:col-span-2';

/** Two columns where there is room. `items-start` keeps a row straight when one field has an error. */
export const FormGrid = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn('grid items-start gap-x-5 gap-y-4 @xl:grid-cols-2', className)}>{children}</div>;

/** One subject of a form. Lines divide the sections inside `FormBody`. */
export function FormSection({ title, toggle, description, children, className }: FormSectionProps) {
  const id = useId();
  return (
    <section aria-labelledby={title ? id : undefined} className={cn('flex flex-col gap-4 py-6', className)}>
      {title && (
        <div>
          <h2 id={id} className="text-base font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
        </div>
      )}
      {toggle}
      {children}
    </section>
  );
}
