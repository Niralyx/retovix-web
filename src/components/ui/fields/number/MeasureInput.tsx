import { Fragment, useState, type Ref } from 'react';
import { appConfig } from '@/config/app.config';
import { useControllableState } from '@/hooks/useControllableState';
import { ControlFrame, FieldShell, innerInputClass, useField, type BaseFieldProps, type FieldAria, type Option, type ValueProps } from '../base';
import { SelectControl } from '../select/SelectControl';
import { parseLocaleNumber } from './NumberInput';

export interface Measure {
  /** One number for each part. */
  values: (number | null)[];
  unit: string;
}

export interface MeasureInputProps extends BaseFieldProps, ValueProps<Measure> {
  units: Option[];
  /** Names of the numbers, such as Length, Width and Height. Without them there is one number. */
  parts?: string[];
  precision?: number;
  ref?: Ref<HTMLInputElement>;
}

/** One or more numbers with a unit that can be chosen: 10 x 20 x 5 cm, 2 kg. */
export function MeasureInput(props: MeasureInputProps) {
  const { shell, aria, state, controlClassName, rest } = useField(props);
  const { units, parts, precision = 3, onBlur, ref } = rest;
  const [measure, setMeasure] = useControllableState<Measure>({
    value: rest.value, defaultValue: rest.defaultValue ?? { values: [], unit: units[0]?.value ?? '' }, onChange: rest.onChange,
  });
  const names = parts ?? [''];
  return (
    <FieldShell shell={shell} {...(parts && { group: 'group' as const })}>
      <ControlFrame state={state} className={controlClassName}>
        {names.map((part, i) => (
          <Fragment key={part}>
            {i > 0 && <span aria-hidden className="text-xs text-muted">x</span>}
            <NumberBox
              {...(parts ? { label: part, center: true } : { aria })}
              ref={i === 0 ? ref : undefined}
              value={measure.values[i] ?? null}
              precision={precision} disabled={state.disabled} readOnly={state.readOnly} onBlur={onBlur}
              onChange={(value) => setMeasure({ ...measure, values: names.map((_, n) => (n === i ? value : (measure.values[n] ?? null))) })}
            />
          </Fragment>
        ))}
        <span className="flex h-full shrink-0 items-center rounded-e-md border-s border-line bg-page">
          <SelectControl
            bare
            aria={{ id: `${aria.id}-unit`, 'aria-describedby': undefined, 'aria-invalid': undefined, 'aria-required': undefined }}
            ariaLabel={typeof props.label === 'string' ? `${props.label} unit` : 'Unit'} state={{ ...state, loading: false }} options={units} value={[measure.unit]}
            renderValue={(option) => option.value}
            onChange={(next) => setMeasure({ ...measure, unit: next[0] ?? measure.unit })}
          />
        </span>
      </ControlFrame>
    </FieldShell>
  );
}

interface NumberBoxProps {
  value: number | null;
  onChange: (value: number | null) => void;
  onBlur?: (() => void) | undefined;
  precision: number;
  disabled: boolean;
  readOnly: boolean;
  label?: string;
  center?: boolean;
  aria?: FieldAria;
  ref?: Ref<HTMLInputElement> | undefined;
}

function NumberBox({ value, onChange, onBlur, precision, label, center, aria, ...box }: NumberBoxProps) {
  // What is being typed, such as "1.", which is not a number yet.
  const [draft, setDraft] = useState<string | null>(null);
  const fit = (n: number) => Number(Math.abs(n).toFixed(precision));
  return (
    <input
      {...aria} {...box}
      type="text" inputMode="decimal" autoComplete="off" placeholder="0" aria-label={label}
      value={draft ?? value?.toLocaleString(appConfig.locale, { maximumFractionDigits: precision }) ?? ''}
      onChange={(event) => {
        const text = event.target.value.replace(/[^\d.,]/g, '');
        const number = parseLocaleNumber(text, appConfig.locale);
        setDraft(text);
        onChange(number === null ? null : fit(number));
      }}
      onBlur={() => {
        setDraft(null);
        onBlur?.();
      }}
      className={center ? `${innerInputClass} w-0 px-1 text-center` : innerInputClass}
    />
  );
}
