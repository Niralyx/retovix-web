import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/fields';
import type { OnboardingModuleItem } from '../../types/onboarding.types';
import { StepActions } from './StepActions';

interface Props {
  initial: OnboardingModuleItem[];
  businessType: string;
  isSaving: boolean;
  onBack: () => void;
  onSave: (modules: OnboardingModuleItem[]) => Promise<void>;
}

export function StepModules({ initial, businessType, isSaving, onBack, onSave }: Props) {
  const [modules, setModules] = useState<OnboardingModuleItem[]>(initial);

  const toggle = (code: string, enabled: boolean) => {
    setModules((prev) => prev.map((item) => (item.code === code ? { ...item, enabled } : item)));
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-base font-semibold text-foreground">Branch modules</h2>
        <p className="mt-1 text-sm text-muted">
          Core billing, stock, purchases, customers, and reports are always on. Enable extra modules needed for your{' '}
          <span className="font-medium text-foreground capitalize">{businessType}</span> branch.
        </p>
      </div>

      {businessType === 'crackers' && (
        <Alert variant="warning" title="Compliance policy">
          Crackers shops keep online cart checkout disabled; online storefronts run as enquiry-only estimates.
        </Alert>
      )}

      <div className="divide-y divide-line rounded-md border border-line bg-surface">
        {modules.map((mod) => (
          <div key={mod.code} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-foreground">{mod.name}</span>
                {mod.suggested && <Badge variant="primary" size="sm">Suggested</Badge>}
                <Badge variant="neutral" size="sm">{mod.release}</Badge>
              </div>
              <p className="mt-1 text-xs text-muted">{mod.description}</p>
            </div>
            <div className="shrink-0">
              <Switch
                label={`Enable ${mod.name}`}
                hideLabel
                value={mod.enabled}
                onChange={(checked) => toggle(mod.code, checked)}
              />
            </div>
          </div>
        ))}
      </div>

      <StepActions
        type="button"
        onBack={onBack}
        isSaving={isSaving}
        onSubmitClick={() => void onSave(modules)}
      />
    </div>
  );
}
