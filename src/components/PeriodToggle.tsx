interface PeriodToggleProps {
  value: 'semana' | 'mes';
  onChange: (next: 'semana' | 'mes') => void;
  ariaLabel?: string;
}

export function PeriodToggle({
  value,
  onChange,
  ariaLabel = 'Período',
}: PeriodToggleProps) {
  return (
    <div
      className="flex items-center gap-1 bg-surface-container-low p-1 rounded-full"
      role="group"
      aria-label={ariaLabel}
    >
      {(['semana', 'mes'] as const).map((option) => {
        const active = value === option;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
              active
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {option === 'semana' ? 'Semana' : 'Mês'}
          </button>
        );
      })}
    </div>
  );
}
