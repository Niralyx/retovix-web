import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface StepActionsProps {
  onBack?: (() => void) | undefined;
  onSkip?: (() => void) | undefined;
  submitLabel?: string;
  isSaving?: boolean;
  onSubmitClick?: (() => void) | undefined;
  type?: 'submit' | 'button';
}

export function StepActions({
  onBack,
  onSkip,
  submitLabel = 'Save & continue',
  isSaving = false,
  onSubmitClick,
  type = 'submit',
}: StepActionsProps) {
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
      <div>
        {onBack && (
          <Button type="button" variant="outline" leftIcon={ArrowLeft} onClick={onBack} disabled={isSaving}>
            Back
          </Button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {onSkip && (
          <Button type="button" variant="ghost" onClick={onSkip} disabled={isSaving}>
            Skip for now
          </Button>
        )}
        <Button
          type={type}
          rightIcon={ArrowRight}
          isLoading={isSaving}
          onClick={onSubmitClick}
        >
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}
