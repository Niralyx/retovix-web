import { ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { get, useFormContext, useFormState } from 'react-hook-form';
import { cn } from '@/lib/cn';

interface MoreFieldsProps {
  title: string;
  /** What is inside, so that nobody has to open it to know. */
  description: string;
  /** The fields inside. An error in one of them opens the section. */
  names: string[];
  children: ReactNode;
}

/** Fields that few people need, folded away. They stay in the form, with their values and checks. */
export function MoreFields({ title, description, names, children }: MoreFieldsProps) {
  const id = useId();
  const [chosen, setChosen] = useState(false);
  const { control } = useFormContext();
  const { errors, submitCount } = useFormState({ control });
  const wrong = names.some((name) => get(errors, name));
  const open = chosen || wrong;
  const content = useRef<HTMLDivElement>(null);

  // The form could not focus a wrong field that was hidden.
  useEffect(() => {
    if (wrong && document.activeElement?.getAttribute('aria-invalid') !== 'true') content.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [wrong, submitCount]);

  return (
    <section>
      <h2>
        <button
          type="button" aria-expanded={open} aria-controls={id} onClick={() => setChosen(!open)}
          className="flex w-full items-center justify-between gap-4 rounded-md py-4 text-start hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <span className="min-w-0"><span className="block text-base font-semibold">{title}</span><span className="block text-sm font-normal text-muted">{description}</span></span>
          <ChevronDown aria-hidden className={cn('size-5 shrink-0 text-muted', open && 'rotate-180')} />
        </button>
      </h2>
      <div ref={content} id={id} hidden={!open} className="pt-1 pb-6">{children}</div>
    </section>
  );
}
