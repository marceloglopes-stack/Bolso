import { HeaderActionButtons, MonthSelector } from './MonthAndPrivacyControls';

interface ScreenHeaderProps {
  eyebrow: string;
  title: string;
  selectedMonth: string;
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
  onSelectMonth,
  hideBalances,
  onToggleHideBalances,
  onOpenSettings,
  alertCount,
  onOpenAlerts,
}: ScreenHeaderProps) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="flex items-center justify-between gap-3 min-w-0 sm:flex-1">
        <div className="flex flex-col min-w-0">
          <span className="text-xs font-semibold text-on-surface-variant">{eyebrow}</span>
          <h1 className="font-headline text-2xl lg:text-[28px] font-semibold text-on-surface tracking-tight leading-tight">
            {title}
          </h1>
        </div>

        <div className="sm:hidden shrink-0">
          <HeaderActionButtons
            hideBalances={hideBalances}
            onToggleHideBalances={onToggleHideBalances}
            onOpenSettings={onOpenSettings}
            showSettingsOnMobile
            alertCount={alertCount}
            onOpenAlerts={onOpenAlerts}
          />
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
        <MonthSelector
          selectedMonth={selectedMonth}
          onSelectMonth={onSelectMonth}
          align="responsive"
        />

        <div className="hidden sm:flex shrink-0">
          <HeaderActionButtons
            hideBalances={hideBalances}
            onToggleHideBalances={onToggleHideBalances}
            onOpenSettings={onOpenSettings}
            showSettingsOnMobile
            alertCount={alertCount}
            onOpenAlerts={onOpenAlerts}
          />
        </div>
      </div>
    </header>
  );
}

