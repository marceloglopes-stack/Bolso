import { MonthAndPrivacyControls } from './MonthAndPrivacyControls';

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
    <header className="flex items-center justify-between gap-4">
      <div className="flex flex-col min-w-0">
        <span className="text-xs font-semibold text-on-surface-variant">{eyebrow}</span>
        <h1 className="font-headline text-2xl lg:text-[28px] font-semibold text-on-surface tracking-tight truncate">
          {title}
        </h1>
      </div>

      <MonthAndPrivacyControls
        selectedMonth={selectedMonth}
        onSelectMonth={onSelectMonth}
        hideBalances={hideBalances}
        onToggleHideBalances={onToggleHideBalances}
        onOpenSettings={onOpenSettings}
        showSettingsOnMobile
        alertCount={alertCount}
        onOpenAlerts={onOpenAlerts}
      />
    </header>
  );
}
