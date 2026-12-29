import { useEffect, useRef, useState } from 'react';
import { Bell, Calendar, ChevronDown, Eye, EyeOff, Settings } from 'lucide-react';
import {
  ALL_MONTHS_KEY,
  AVAILABLE_MONTHS,
  getMonthOptionLabel,
  isAllMonths,
} from '../utils/format';

interface MonthSelectorProps {
  selectedMonth: string;
  onSelectMonth: (monthKey: string) => void;
  align?: 'left' | 'right' | 'responsive';
}

export function MonthSelector({
  selectedMonth,
  onSelectMonth,
  align = 'right',
}: MonthSelectorProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const currentLabel = getMonthOptionLabel(selectedMonth);
  const allSelected = isAllMonths(selectedMonth);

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

  const menuAlignClass =
    align === 'left'
      ? 'left-0'
      : align === 'responsive'
      ? 'left-0 sm:left-auto sm:right-0'
      : 'right-0';

  return (
    <div className="relative shrink-0" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`Selecionar período: ${currentLabel}`}
        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-full bg-surface-container-lowest text-on-surface shadow-bolso-soft hover:bg-surface-container-low transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
      >
        <Calendar className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
        <span className="text-xs font-semibold">{currentLabel}</span>
        <ChevronDown className="w-3.5 h-3.5 text-on-surface-variant shrink-0" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Períodos disponíveis"
          className={`absolute ${menuAlignClass} mt-2 w-40 rounded-xl bg-surface-container-lowest shadow-lg border border-surface-container p-1.5 z-40`}
        >
          <div className="border-b border-surface-container mb-1 pb-1">
            <button
              type="button"
              role="option"
              aria-selected={allSelected}
              onClick={() => {
                onSelectMonth(ALL_MONTHS_KEY);
                setOpen(false);
              }}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                allSelected
                  ? 'bg-surface-variant text-primary font-semibold'
                  : 'text-on-surface hover:bg-surface-container-low'
              }`}
            >
              Todos
            </button>
          </div>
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
  );
}

interface HeaderActionButtonsProps {
  hideBalances: boolean;
  onToggleHideBalances: () => void;
  onOpenSettings?: () => void;
  showSettingsOnMobile?: boolean;
  alertCount?: number;
  onOpenAlerts?: () => void;
}

export function HeaderActionButtons({
  hideBalances,
  onToggleHideBalances,
  onOpenSettings,
  showSettingsOnMobile = false,
  alertCount = 0,
  onOpenAlerts,
}: HeaderActionButtonsProps) {
  return (
    <div className="flex items-center gap-2 shrink-0">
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

interface MonthAndPrivacyControlsProps extends HeaderActionButtonsProps {
  selectedMonth: string;
  onSelectMonth: (monthKey: string) => void;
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
  return (
    <div className="flex items-center gap-2 shrink-0">
      <MonthSelector selectedMonth={selectedMonth} onSelectMonth={onSelectMonth} />
      <HeaderActionButtons
        hideBalances={hideBalances}
        onToggleHideBalances={onToggleHideBalances}
        onOpenSettings={onOpenSettings}
        showSettingsOnMobile={showSettingsOnMobile}
        alertCount={alertCount}
        onOpenAlerts={onOpenAlerts}
      />
    </div>
  );
}

