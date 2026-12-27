import { ReactNode } from 'react';
import {
  ArrowLeft,
  CreditCard,
  Home,
  PieChart,
  Plus,
  ReceiptText,
  Settings,
  Wallet,
} from 'lucide-react';
import type { ScreenId, UserProfile } from '../types/bolso';
import { PWAInstallButton } from './PWAInstallControl';

interface AppShellProps {
  activeScreen: ScreenId;
  user: UserProfile;
  onNavigate: (screen: ScreenId) => void;
  onQuickAdd: () => void;
  children: ReactNode;
  backTarget?: ScreenId;
  backTitle?: string;
}

const PRIMARY_NAV: { id: ScreenId; label: string; icon: typeof Home }[] = [
  { id: 'dashboard', label: 'Início', icon: Home },
  { id: 'statement', label: 'Extrato', icon: ReceiptText },
  { id: 'budgets', label: 'Orçamentos', icon: PieChart },
  { id: 'cards', label: 'Cartões', icon: CreditCard },
];

function isMainTabScreen(screen: ScreenId): boolean {
  return screen === 'dashboard' || screen === 'statement' || screen === 'budgets' || screen === 'cards';
}

export function AppShell({
  activeScreen,
  user,
  onNavigate,
  onQuickAdd,
  children,
  backTarget = 'dashboard',
  backTitle,
}: AppShellProps) {
  if (activeScreen === 'auth') {
    return <div className="min-h-screen bg-surface text-on-surface">{children}</div>;
  }

  const isMain = isMainTabScreen(activeScreen);

  return (
    <div className="min-h-screen bg-surface text-on-surface flex">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Menu lateral"
        className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-surface-container-lowest border-r border-surface-container px-4 py-6 justify-between"
      >
        <div className="flex flex-col gap-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-3 px-2 text-left rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            <span className="w-10 h-10 rounded-xl bg-primary text-on-primary inline-flex items-center justify-center shadow-bolso-primary shrink-0">
              <Wallet className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="font-headline text-xl font-bold tracking-tight text-on-surface whitespace-nowrap">
              Bolso
            </span>
          </button>

          {/* Primary CTA */}
          <button
            type="button"
            onClick={onQuickAdd}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container active:scale-[0.99] transition-colors shadow-bolso-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Nova transação</span>
          </button>

          {/* Navigation Links */}
          <nav className="flex flex-col gap-1" aria-label="Navegação principal">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
                    active
                      ? 'bg-surface-variant text-primary font-semibold'
                      : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" strokeWidth={active ? 2.4 : 2} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <div className="h-px bg-surface-container my-2" />

            <button
              type="button"
              onClick={() => onNavigate('settings')}
              aria-current={activeScreen === 'settings' ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
                activeScreen === 'settings'
                  ? 'bg-surface-variant text-primary font-semibold'
                  : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
              }`}
            >
              <Settings className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Configurações</span>
            </button>
          </nav>
        </div>

        <div className="flex flex-col gap-3">
          <PWAInstallButton />

          {/* User Footer Card */}
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="flex items-center gap-3 p-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            <span className="w-10 h-10 rounded-full bg-primary text-on-primary text-sm font-headline font-bold inline-flex items-center justify-center shrink-0">
              {user.initials}
            </span>
            <span className="flex flex-col min-w-0">
              <span className="text-sm font-semibold text-on-surface truncate">{user.name}</span>
              <span className="text-xs text-on-surface-variant truncate">{user.email}</span>
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual Back Header for Task Flow Screens */}
        {!isMain && (
          <header className="w-full max-w-[430px] lg:max-w-3xl mx-auto px-5 lg:px-8 pt-6 pb-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigate(backTarget)}
              aria-label="Voltar"
              className="w-10 h-10 rounded-full bg-surface-container-lowest text-on-surface shadow-bolso-soft hover:bg-surface-container-low inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>

            <h1 className="font-headline text-xl font-semibold text-on-surface truncate">
              {backTitle}
            </h1>

            <div className="w-10 h-10 shrink-0" aria-hidden="true" />
          </header>
        )}

        <div
          className={`flex-1 w-full mx-auto ${
            isMain ? 'max-w-[430px] lg:max-w-5xl xl:max-w-6xl' : 'max-w-[430px] lg:max-w-3xl'
          }`}
        >
          {children}
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar with Integrated Quick-Add Action */}
      {isMain && (() => {
        const renderMobileTab = (item: (typeof PRIMARY_NAV)[number]) => {
          const Icon = item.icon;
          const active = activeScreen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 min-h-[48px] py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg cursor-pointer ${
                active ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Icon className="w-[22px] h-[22px]" strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" />
              <span className="text-[11px] font-medium leading-none whitespace-nowrap">{item.label}</span>
            </button>
          );
        };

        return (
          <nav
            aria-label="Navegação principal"
            className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface-container-lowest/95 backdrop-blur-md border-t border-surface-container px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]"
          >
            <div className="max-w-[430px] mx-auto grid grid-cols-5 items-center">
              {PRIMARY_NAV.slice(0, 2).map(renderMobileTab)}

              <div className="flex items-center justify-center">
                <button
                  type="button"
                  onClick={onQuickAdd}
                  aria-label="Registrar novo lançamento"
                  className="-mt-4 w-12 h-12 rounded-full bg-primary text-on-primary shadow-bolso-primary hover:bg-primary-container active:scale-95 transition-transform flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary cursor-pointer"
                >
                  <Plus className="w-6 h-6" strokeWidth={2.5} aria-hidden="true" />
                </button>
              </div>

              {PRIMARY_NAV.slice(2).map(renderMobileTab)}
            </div>
          </nav>
        );
      })()}
    </div>
  );
}
