import { ReactNode } from 'react';
import { Check } from 'lucide-react';

const FIELD_BASE =
  'w-full rounded-xl border border-outline-variant bg-surface text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';

export const FIELD_INPUT_CLASS = `${FIELD_BASE} px-4 py-3 placeholder:text-on-surface-variant`;
export const FIELD_INPUT_NUM_CLASS = `${FIELD_INPUT_CLASS} tabular-nums`;
export const FIELD_INPUT_MONO_CLASS = `${FIELD_INPUT_CLASS} font-mono tabular-nums`;
export const FIELD_INPUT_COMPACT_CLASS = `${FIELD_BASE} px-4 py-2.5`;
export const FIELD_INPUT_TRAILING_ICON_CLASS = `${FIELD_BASE} pl-4 pr-12 py-3 placeholder:text-on-surface-variant`;
export const FIELD_SELECT_COMPACT_CLASS = `${FIELD_BASE} px-3 py-3`;

interface FormFooterProps {
  label: string;
}

export function FormFooter({ label }: FormFooterProps) {
  return (
    <footer className="fixed bottom-0 inset-x-0 z-30 lg:pl-64 bg-surface/95 backdrop-blur-sm border-t border-surface-container px-5 py-4">
      <div className="max-w-[430px] lg:max-w-3xl mx-auto">
        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container active:scale-[0.99] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
        >
          <Check className="w-5 h-5" aria-hidden="true" />
          <span>{label}</span>
        </button>
      </div>
    </footer>
  );
}

interface CurrencyHeroInputProps {
  id: string;
  sectionLabel: string;
  label: string;
  badgeText: string;
  badgeClassName?: string;
  value: string;
  onChange: (next: string) => void;
  inputAriaLabel: string;
  error?: string | null;
  placeholder?: string;
  footer?: ReactNode;
}

export function CurrencyHeroInput({
  id,
  sectionLabel,
  label,
  badgeText,
  badgeClassName = 'text-primary',
  value,
  onChange,
  inputAriaLabel,
  error,
  placeholder = '0,00',
  footer,
}: CurrencyHeroInputProps) {
  return (
    <section
      aria-label={sectionLabel}
      className="bg-surface-container-lowest rounded-[20px] p-5 lg:p-6 shadow-bolso flex flex-col gap-2"
    >
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-semibold text-on-surface-variant">
          {label}
        </label>
        <span className={`text-xs font-semibold ${badgeClassName}`}>{badgeText}</span>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="font-headline text-xl text-on-surface-variant">R$</span>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          aria-label={inputAriaLabel}
          className="w-full border-0 bg-transparent p-0 font-display text-[32px] lg:text-[38px] font-bold text-on-surface placeholder:text-on-surface-variant/45 tabular-nums focus:outline-none focus:ring-0"
        />
      </div>
      {error && <p className="text-xs font-medium text-error">{error}</p>}
      {footer}
    </section>
  );
}
