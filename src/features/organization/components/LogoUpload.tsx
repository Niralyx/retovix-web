import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { checkFiles } from '@/components/ui/fields/upload/file-rules';
import { Spinner } from '@/components/ui/loader';
import { toast } from '@/components/ui/toast';
import { getErrorMessage } from '@/services/api-error';
import { useSaveLogo } from '../hooks/useBusinessProfile';

const TYPES = 'image/png,image/jpeg,image/webp';
const MAX_BYTES = 1024 * 1024;

/** Saves at once, apart from the form beside it. */
export function LogoUpload({ organizationId, logo }: { organizationId: string; logo: string | null }) {
  const id = useId();
  const save = useSaveLogo(organizationId);
  const [problem, setProblem] = useState<string>();
  const send = (file: File | null) => {
    setProblem(undefined);
    save.mutate(file, {
      onSuccess: () => void toast.success(file ? 'Logo saved.' : 'Logo removed.'),
      onError: (error) => setProblem(getErrorMessage(error)),
    });
  };

  return (
    <div className="text-xs text-muted">
      <div className="relative grid h-25 w-52 place-items-center overflow-hidden rounded-md border border-dashed border-control-line bg-surface hover:border-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus">
        {save.isPending ? <Spinner /> : logo ? <img src={logo} alt="Your logo" className="size-full object-contain p-2" /> : <span className="text-sm text-primary">Upload your logo</span>}
        <input
          type="file"
          accept={TYPES}
          aria-label={logo ? 'Replace your logo' : 'Upload your logo'}
          aria-describedby={id}
          title=""
          disabled={save.isPending}
          onChange={(event) => {
            const { accepted, problems } = checkFiles([...(event.target.files ?? [])].slice(0, 1), [], { accept: TYPES, maxSize: MAX_BYTES });
            event.target.value = '';
            if (accepted[0]) send(accepted[0]);
            else setProblem(problems[0]);
          }}
          className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
        />
      </div>
      <div id={id}>
        {problem && <p role="alert" className="mt-2 text-danger">{problem}</p>}
        <p className="mt-2">This logo will appear on transactions and email notifications.</p>
        <p className="mt-1">Preferred size: 230 x 60 pixels. PNG, JPEG or WebP, at most 1 MB.</p>
      </div>
      {logo && <Button variant="link" size="sm" className="mt-1 px-0" disabled={save.isPending} onClick={() => send(null)}>Remove logo</Button>}
    </div>
  );
}
