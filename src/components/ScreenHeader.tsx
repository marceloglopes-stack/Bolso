import type { MonthOption } from '../types/bolso';
import { HeaderActionButtons, MonthSelector } from './MonthAndPrivacyControls';

interface ScreenHeaderProps {
  eyebrow: string;
  title: string;
  selectedMonth: string;
  availableMonths: MonthOption[];
  onSelectMonth: (monthKey: string) => void;
  hideBalances: boolean;
  onToggleHideBalances: () => void;
  onOpenSettings: () => void;
  alertCount?: number;
  onOpenAlerts?: () => void;
}

export function ScreenHeader({
  eyebrow,
  title,
  selectedMonth,
  availableMonths,
  onSelectMonth,
  hideBalances,
  onToggleHideBalances,
  onOpenSettings,
  alertCount,
  onOpenAlerts,
}: ScreenHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-3 sm:flex-nowrap sm:gap-4">
      <div className="order-1 flex flex-col min-w-0 flex-1">
        <span className="text-xs font-semibold text-on-surface-variant">{eyebrow}</span>
        <h1 className="font-headline text-2xl lg:text-[28px] font-semibold text-on-surface tracking-tight leading-tight">
          {title}
        </h1>
      </div>

      <div className="order-3 w-full sm:order-2 sm:w-auto flex items-center justify-start sm:justify-end shrink-0">
        <MonthSelector
          selectedMonth={selectedMonth}
          availableMonths={availableMonths}
          onSelectMonth={onSelectMonth}
          align="responsive"
        />
      </div>

      <div className="order-2 sm:order-3 shrink-0">
        <HeaderActionButtons
          hideBalances={hideBalances}
          onToggleHideBalances={onToggleHideBalances}
          onOpenSettings={onOpenSettings}
          showSettingsOnMobile
          alertCount={alertCount}
          onOpenAlerts={onOpenAlerts}
        />
      </div>
    </header>
  );
}

