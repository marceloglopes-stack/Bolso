import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Minus,
  Plus,
  TrendingUp,
} from 'lucide-react';
import { CategoryIcon } from '../components/Icons';
import { PeriodToggle } from '../components/PeriodToggle';
import { ProgressBar } from '../components/ProgressBar';
import { ScreenHeader } from '../components/ScreenHeader';
import { TransactionRow } from '../components/TransactionRow';
import type {
  Category,
  MonthOption,
  ScreenId,
  Transaction,
  TransactionType,
  UserProfile,
} from '../types/bolso';
import {
  buildMonthOption,
  daysDiffFromToday,
  formatBRL,
  formatShortDate,
  getColorTokenClasses,
  getCurrentMonthKey,
  getFirstName,
  getTodayIsoDate,
  getYesterdayIsoDate,
  isAllMonths,
  maskValue,
} from '../utils/format';

interface DashboardScreenProps {
  user: UserProfile;
  selectedMonth: string;
  availableMonths: MonthOption[];
  onSelectMonth: (monthKey: string) => void;
  hideBalances: boolean;
  onToggleHideBalances: () => void;
  availableBalance: number;
  monthIncome: number;
  monthExpenses: number;
  monthTransactions: Transaction[];
  allTransactions: Transaction[];
  categories: Category[];
  onNavigate: (screen: ScreenId) => void;
  onQuickAction: (type: TransactionType) => void;
  onSelectTransaction: (tx: Transaction) => void;
  onJumpToCategory: (categoryId: string) => void;
  alertCount?: number;
  onOpenAlerts?: () => void;
}

export function DashboardScreen({
  user,
  selectedMonth,
  availableMonths,
  onSelectMonth,
  hideBalances,
  onToggleHideBalances,
  availableBalance,
  monthIncome,
  monthExpenses,
  monthTransactions,
  allTransactions,
  categories,
  onNavigate,
  onQuickAction,
  onSelectTransaction,
  onJumpToCategory,
  alertCount,
  onOpenAlerts,
}: DashboardScreenProps) {
  const [period, setPeriod] = useState<'semana' | 'mes'>('mes');
  const [selectedCatCard, setSelectedCatCard] = useState<string>('moradia');

  const todayIso = getTodayIsoDate();
  const yesterdayIso = getYesterdayIsoDate();
  const currentMonthKey = getCurrentMonthKey();

  const isAll = isAllMonths(selectedMonth);
  const monthObj =
    availableMonths.find((m) => m.key === selectedMonth) ?? buildMonthOption(selectedMonth);
  const limit = user.monthlyGlobalLimit;
  const rawLimitPct = limit > 0 ? Math.round((monthExpenses / limit) * 100) : 0;
  const remaining = limit - monthExpenses;
  const isWarning = rawLimitPct >= 80 && rawLimitPct < 100;
  const isOver = rawLimitPct >= 100;

  const categoryBreakdown = useMemo(() => {
    const monthExpensesOnly = monthTransactions.filter(
      (t) => t.type === 'despesa' && !t.isInvoicePayment
    );
    const isCurrentMonth = selectedMonth === currentMonthKey;
    const weekAnchor = isCurrentMonth
      ? todayIso
      : monthExpensesOnly.reduce((max, t) => (t.date > max ? t.date : max), '');

    const baseTx =
      period === 'semana'
        ? (isCurrentMonth ? allTransactions : monthExpensesOnly).filter((t) => {
            if (t.type !== 'despesa' || t.isInvoicePayment || !weekAnchor) return false;
            const diff = daysDiffFromToday(t.date, weekAnchor);
            return diff >= 0 && diff <= 7;
          })
        : monthExpensesOnly;

    const total = baseTx.reduce((sum, t) => sum + t.amount, 0);
    const byCat = new Map<string, number>();
    for (const tx of baseTx) {
      byCat.set(tx.categoryId, (byCat.get(tx.categoryId) ?? 0) + tx.amount);
    }

    const groups: {
      id: string;
      name: string;
      amount: number;
      pct: number;
      icon: Category['icon'];
      colorToken: Category['colorToken'];
      filterId: string;
    }[] = [];

    for (const id of ['moradia', 'alimentacao', 'transporte']) {
      const cat = categories.find((c) => c.id === id);
      if (!cat) continue;
      const amt = byCat.get(id) ?? 0;
      groups.push({
        id: cat.id,
        name: cat.name,
        amount: amt,
        pct: total > 0 ? Math.round((amt / total) * 100) : 0,
        icon: cat.icon,
        colorToken: cat.colorToken,
        filterId: cat.id,
      });
    }

    const healthLeisureAmt = (byCat.get('saude') ?? 0) + (byCat.get('lazer') ?? 0);
    groups.push({
      id: 'saude-lazer',
      name: 'Saúde e Lazer',
      amount: healthLeisureAmt,
      pct: total > 0 ? Math.round((healthLeisureAmt / total) * 100) : 0,
      icon: 'fitness_center',
      colorToken: 'inverse',
      filterId: 'saude-lazer',
    });

    for (const cat of categories) {
      if (cat.isDefault || cat.type !== 'despesa' || !cat.showInCharts) continue;
      const amt = byCat.get(cat.id) ?? 0;
      groups.push({
        id: cat.id,
        name: cat.name,
        amount: amt,
        pct: total > 0 ? Math.round((amt / total) * 100) : 0,
        icon: cat.icon,
        colorToken: cat.colorToken,
        filterId: cat.id,
      });
    }

    return groups;
  }, [period, selectedMonth, currentMonthKey, todayIso, allTransactions, monthTransactions, categories]);

  const recentTransactions = useMemo(
    () =>
      [...monthTransactions]
        .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))
        .slice(0, 5),
    [monthTransactions]
  );

  const getCategory = (id: string) => categories.find((c) => c.id === id);

  return (
    <div className="px-5 lg:px-8 pt-6 pb-28 lg:pb-12 flex flex-col gap-6 lg:gap-7">
      <ScreenHeader
        eyebrow={`Bom dia, ${getFirstName(user.name)}`}
        title="Seu painel"
        selectedMonth={selectedMonth}
        availableMonths={availableMonths}
        onSelectMonth={onSelectMonth}
        hideBalances={hideBalances}
        onToggleHideBalances={onToggleHideBalances}
        onOpenSettings={() => onNavigate('settings')}
        alertCount={alertCount}
        onOpenAlerts={onOpenAlerts}
      />

      {/* Main Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-start">
        {/* Left Column */}
        <div className="lg:col-span-7 flex flex-col gap-6 lg:gap-7">
          {/* Hero Balance Card */}
          <section
            aria-label="Resumo financeiro do mês"
            className="bg-surface-container-lowest rounded-[20px] p-5 lg:p-6 shadow-bolso flex flex-col gap-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-xs font-semibold text-on-surface-variant">
                  {isAll ? 'Saldo acumulado' : 'Saldo disponível'}
                </span>
                <p className="font-display text-[32px] lg:text-[38px] font-bold text-on-surface leading-tight tracking-tight tabular-nums truncate">
                  {maskValue(formatBRL(availableBalance), hideBalances)}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 whitespace-nowrap pt-0.5 ${
                  isOver ? 'text-error' : isWarning ? 'text-secondary' : 'text-primary'
                }`}
              >
                {isOver || isWarning ? (
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{isOver ? 'Acima do limite' : isWarning ? 'Atenção' : 'No ritmo'}</span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-surface-container-low rounded-2xl p-3.5 lg:p-4 flex flex-col gap-1">
                <div className="flex items-center gap-1.5">
                  <ArrowDown className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                  <span className="text-xs font-medium text-on-surface-variant">Entradas</span>
                </div>
                <span className="text-base lg:text-lg font-semibold text-primary tabular-nums truncate">
                  {maskValue(formatBRL(monthIncome), hideBalances, true)}
                </span>
              </div>

              <div className="bg-surface-container-low rounded-2xl p-3.5 lg:p-4 flex flex-col gap-1">
                <div className="flex items-center gap-1.5">
                  <ArrowUp className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
                  <span className="text-xs font-medium text-on-surface-variant">Saídas</span>
                </div>
                <span className="text-base lg:text-lg font-semibold text-on-surface tabular-nums truncate">
                  {maskValue(formatBRL(monthExpenses), hideBalances, true)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-on-surface">
                  {isAll ? 'Limite (ref. mensal)' : 'Limite mensal'}
                </span>
                <span className="text-on-surface-variant tabular-nums">
                  <strong className="font-semibold text-on-surface">
                    {maskValue(formatBRL(monthExpenses), hideBalances, true)}
                  </strong>{' '}
                  de {maskValue(formatBRL(limit), hideBalances, true)}
                </span>
              </div>
              <ProgressBar
                value={rawLimitPct}
                label={`${rawLimitPct}% do limite mensal utilizado`}
                tone={isOver ? 'danger' : isWarning ? 'warning' : 'primary'}
                size="md"
              />
              <p className="text-xs text-on-surface-variant tabular-nums">
                {remaining >= 0
                  ? isAll
                    ? `Você ainda tem ${maskValue(formatBRL(remaining), hideBalances, true)} dentro da referência mensal considerando todos os meses.`
                    : `Você ainda tem ${maskValue(formatBRL(remaining), hideBalances, true)} livres em ${monthObj.label.toLowerCase()}.`
                  : isAll
                  ? `O total acumulado ultrapassou a referência mensal em ${maskValue(formatBRL(Math.abs(remaining)), hideBalances, true)}.`
                  : `Você ultrapassou o limite mensal em ${maskValue(formatBRL(Math.abs(remaining)), hideBalances, true)}.`}
              </p>
            </div>
          </section>

          {/* Quick Actions */}
          <section aria-label="Atalhos rápidos" className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => onQuickAction('receita')}
              className="bg-surface-container-lowest rounded-[20px] py-3.5 px-2 shadow-bolso-soft hover:bg-surface-container-low active:scale-[0.98] transition-colors flex flex-col items-center gap-1.5 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              <span className="w-10 h-10 rounded-full bg-surface-variant text-primary inline-flex items-center justify-center">
                <Plus className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="text-xs font-semibold text-on-surface whitespace-nowrap">Receita</span>
            </button>

            <button
              type="button"
              onClick={() => onQuickAction('despesa')}
              className="bg-surface-container-lowest rounded-[20px] py-3.5 px-2 shadow-bolso-soft hover:bg-surface-container-low active:scale-[0.98] transition-colors flex flex-col items-center gap-1.5 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              <span className="w-10 h-10 rounded-full bg-secondary-container text-on-secondary-container inline-flex items-center justify-center">
                <Minus className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="text-xs font-semibold text-on-surface whitespace-nowrap">Despesa</span>
            </button>

            <button
              type="button"
              onClick={() => onQuickAction('transferencia')}
              className="bg-surface-container-lowest rounded-[20px] py-3.5 px-2 shadow-bolso-soft hover:bg-surface-container-low active:scale-[0.98] transition-colors flex flex-col items-center gap-1.5 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              <span className="w-10 h-10 rounded-full bg-surface-container-low text-on-surface inline-flex items-center justify-center">
                <ArrowLeftRight className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="text-xs font-semibold text-on-surface whitespace-nowrap">Transferir</span>
            </button>
          </section>

          {/* Gastos por Categoria */}
          <section aria-label="Gastos por categoria" className="flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-xl font-semibold text-on-surface">Por categoria</h2>
              <PeriodToggle value={period} onChange={setPeriod} ariaLabel="Período" />
            </div>

            <div className="grid grid-cols-2 gap-3 items-stretch">
              {categoryBreakdown.map((item) => {
                const selected = selectedCatCard === item.id;
                const colors = getColorTokenClasses(item.colorToken);
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      if (selected) {
                        onJumpToCategory(item.filterId);
                      } else {
                        setSelectedCatCard(item.id);
                      }
                    }}
                    className={`h-full text-left bg-surface-container-lowest rounded-[20px] p-4 shadow-bolso-soft hover:bg-surface-container-low flex flex-col justify-between gap-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
                      selected ? 'ring-2 ring-primary' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <span
                        className={`w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 ${colors.bgSoft} ${colors.fgSoft}`}
                      >
                        <CategoryIcon name={item.icon} className="w-[18px] h-[18px]" />
                      </span>
                      <span
                        className={`text-xs font-semibold tabular-nums ${
                          item.id === 'alimentacao' ? 'text-secondary' : 'text-on-surface-variant'
                        }`}
                      >
                        {item.pct}%
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-sm font-semibold text-on-surface truncate">
                        {item.name}
                      </span>
                      <span className="text-base font-semibold text-on-surface tabular-nums truncate">
                        {maskValue(formatBRL(item.amount), hideBalances, true)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Recent Transactions */}
        <section aria-label="Últimas movimentações" className="lg:col-span-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-xl font-semibold text-on-surface">
              Últimas movimentações
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('statement')}
              className="text-xs font-semibold text-primary hover:underline whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded cursor-pointer"
            >
              Ver extrato
            </button>
          </div>

          <div className="bg-surface-container-lowest rounded-[20px] p-2 shadow-bolso">
            {recentTransactions.length === 0 ? (
              <div className="px-4 py-10 text-center flex flex-col items-center gap-2">
                <p className="text-sm font-medium text-on-surface">
                  {isAll
                    ? 'Sem movimentações registradas'
                    : `Sem movimentações em ${monthObj.label.toLowerCase()}`}
                </p>
                <button
                  type="button"
                  onClick={() => onQuickAction('despesa')}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  Registrar primeiro lançamento
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-surface-container">
                {recentTransactions.map((tx) => {
                  const cat = getCategory(tx.categoryId);
                  const subtitle = `${tx.type === 'transferencia' ? 'Transferência' : cat?.name ?? 'Outros'} · ${formatShortDate(tx.date)}${tx.date === todayIso || tx.date === yesterdayIso ? `, ${tx.time}` : ''}`;
                  return (
                    <TransactionRow
                      key={tx.id}
                      transaction={tx}
                      category={cat}
                      subtitle={subtitle}
                      hideBalances={hideBalances}
                      onSelect={onSelectTransaction}
                    />
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
