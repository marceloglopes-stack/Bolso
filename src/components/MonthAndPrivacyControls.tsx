import { useEffect, useRef, useState } from 'react';
import { Bell, Calendar, ChevronDown, Eye, EyeOff, Settings } from 'lucide-react';
import { AVAILABLE_MONTHS } from '../utils/format';

interface MonthAndPrivacyControlsProps {
  selectedMonth: string;
  onSelectMonth: (monthKey: string) => void;
  hideBalances: boolean;
  onToggleHideBalances: () => void;
  onOpenSettings?: () => void;
  showSettingsOnMobile?: boolean;
  alertCount?: number;
  onOpenAlerts?: () => void;
}

export function MonthAndPrivacyControls({
  selectedMonth,
  onSelectMonth,
  hideBalances,
  onToggleHideBalances,
  onOpenSettings,
  showSettingsOnMobile = false,
  alertCount = 0,
  onOpenAlerts,
}: MonthAndPrivacyControlsProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const current = AVAILABLE_MONTHS.find((m) => m.key === selectedMonth) ?? AVAILABLE_MONTHS[0];

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div className="flex items-center gap-2 shrink-0">
      <div className="relative" ref={containerRef}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-label={`Selecionar mês: ${current.label}`}
          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-full bg-surface-container-lowest text-on-surface shadow-bolso-soft hover:bg-surface-container-low transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
        >
          <Calendar className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          <span className="text-xs font-semibold">{current.label}</span>
          <ChevronDown className="w-3.5 h-3.5 text-on-surface-variant shrink-0" aria-hidden="true" />
        </button>

        {open && (
          <div
            role="listbox"
            aria-label="Meses disponíveis"
            className="absolute right-0 mt-2 w-40 rounded-xl bg-surface-container-lowest shadow-lg border border-surface-container p-1.5 z-40"
          >
            {AVAILABLE_MONTHS.map((m) => {
              const active = m.key === selectedMonth;
              return (
                <button
                  key={m.key}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onSelectMonth(m.key);
                    setOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-surface-variant text-primary font-semibold'
                      : 'text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onToggleHideBalances}
        aria-label={hideBalances ? 'Mostrar valores' : 'Ocultar valores'}
        aria-pressed={hideBalances}
        className="w-10 h-10 rounded-full bg-surface-container-lowest text-on-surface shadow-bolso-soft hover:bg-surface-container-low inline-flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
      >
        {hideBalances ? (
          <EyeOff className="w-5 h-5" aria-hidden="true" />
        ) : (
          <Eye className="w-5 h-5" aria-hidden="true" />
        )}
      </button>

      {onOpenAlerts && (
        <button
          type="button"
          onClick={onOpenAlerts}
          aria-label={
            alertCount > 0
              ? `Vencimentos e atrasos (${alertCount} ${alertCount === 1 ? 'alerta' : 'alertas'})`
              : 'Ver vencimentos e atrasos'
          }
          className="relative w-10 h-10 rounded-full bg-surface-container-lowest text-on-surface shadow-bolso-soft hover:bg-surface-container-low inline-flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
        >
          <Bell className="w-5 h-5" aria-hidden="true" />
          {alertCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-error text-on-error text-[10px] font-bold leading-none inline-flex items-center justify-center tabular-nums">
              {alertCount > 9 ? '9+' : alertCount}
            </span>
          )}
        </button>
      )}

      {showSettingsOnMobile && onOpenSettings && (
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Abrir configurações"
          className="lg:hidden w-10 h-10 rounded-full bg-surface-container-lowest text-on-surface shadow-bolso-soft hover:bg-surface-container-low inline-flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
        >
          <Settings className="w-5 h-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
