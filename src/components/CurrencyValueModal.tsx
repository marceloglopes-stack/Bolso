import { Modal } from './Modal';

interface CurrencyValueModalProps {
  open: boolean;
  title: string;
  fieldLabel: string;
  submitLabel: string;
  value: string;
  error: string | null;
  onChange: (next: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}

export function CurrencyValueModal({
  open,
  title,
  fieldLabel,
  submitLabel,
  value,
  error,
  onChange,
  onClose,
  onSubmit,
}: CurrencyValueModalProps) {
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-on-surface-variant">{fieldLabel}</span>
          <div className="flex items-baseline gap-2 rounded-xl border border-outline-variant bg-surface px-4 py-3 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
            <span className="font-headline text-lg text-on-surface-variant">R$</span>
            <input
              type="text"
              inputMode="decimal"
              value={value}
              placeholder="0,00"
              onChange={(e) => onChange(e.target.value)}
              className="w-full bg-transparent border-0 p-0 font-display text-2xl font-bold text-on-surface placeholder:text-on-surface-variant/45 tabular-nums focus:outline-none"
            />
          </div>
          {error && <p className="text-xs font-medium text-error">{error}</p>}
        </label>
        <button
          type="button"
          onClick={onSubmit}
          className="w-full py-3 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer"
        >
          {submitLabel}
        </button>
      </div>
    </Modal>
  );
}
