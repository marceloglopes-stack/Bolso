import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { CategoryIcon } from '../components/Icons';
import { Modal } from '../components/Modal';
import { PeriodToggle } from '../components/PeriodToggle';
import { ProgressBar } from '../components/ProgressBar';
import { ScreenHeader } from '../components/ScreenHeader';
import type { Budget, Category, Goal, Transaction, UserProfile } from '../types/bolso';
import {
  AVAILABLE_MONTHS,
  formatBRL,
  formatBRLInput,
  maskValue,
  validatePositiveAmount,
} from '../utils/format';

interface BudgetsScreenProps {
  user: UserProfile;
  selectedMonth: string;
  onSelectMonth: (monthKey: string) => void;
  hideBalances: boolean;
  onToggleHideBalances: () => void;
  monthExpenses: number;
  monthTransactions: Transaction[];
  categories: Category[];
  budgets: Budget[];
  goals: Goal[];
  onOpenAddPlan: (initialMode: 'budget' | 'goal') => void;
  onDeleteBudget: (budgetId: string) => void;
  onDepositGoal: (goalId: string, amount: number) => void;
  onDeleteGoal: (goalId: string) => void;
  onOpenSettings: () => void;
}

export function BudgetsScreen({
  user,
  selectedMonth,
  onSelectMonth,
  hideBalances,
  onToggleHideBalances,
  monthExpenses,
  monthTransactions,
  categories,
  budgets,
  goals,
  onOpenAddPlan,
  onDeleteBudget,
  onDepositGoal,
  onDeleteGoal,
  onOpenSettings,
}: BudgetsScreenProps) {
  const [period, setPeriod] = useState<'semana' | 'mes'>('mes');
  const [depositGoalTarget, setDepositGoalTarget] = useState<Goal | null>(null);
  const [depositRaw, setDepositRaw] = useState('200,00');
  const [depositError, setDepositError] = useState<string | null>(null);

  const monthObj = AVAILABLE_MONTHS.find((m) => m.key === selectedMonth) ?? AVAILABLE_MONTHS[0];
  const limit = user.monthlyGlobalLimit;
  const remaining = Math.max(0, limit - monthExpenses);
  const over = monthExpenses > limit;
  const rawPct = limit > 0 ? Math.round((monthExpenses / limit) * 100) : 0;

  const spentByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of monthTransactions) {
      if (tx.type !== 'despesa' || tx.isInvoicePayment) continue;
      map.set(tx.categoryId, (map.get(tx.categoryId) ?? 0) + tx.amount);
    }
    return map;
  }, [monthTransactions]);

  const handleConfirmDeposit = () => {
    if (!depositGoalTarget) return;
    const { value, error } = validatePositiveAmount(depositRaw);
    if (error) {
      setDepositError(error);
      return;
    }
    setDepositError(null);
    onDepositGoal(depositGoalTarget.id, value);
    setDepositGoalTarget(null);
  };

  return (
    <div className="px-5 lg:px-8 pt-6 pb-28 lg:pb-12 flex flex-col gap-6 lg:gap-7">
      <ScreenHeader
        eyebrow="Planejamento"
        title="Orçamentos"
        selectedMonth={selectedMonth}
        onSelectMonth={onSelectMonth}
        hideBalances={hideBalances}
        onToggleHideBalances={onToggleHideBalances}
        onOpenSettings={onOpenSettings}
      />

      {/* Overall Monthly Limit Card */}
      <section
        aria-label="Limite mensal geral"
        className="bg-surface-container-lowest rounded-[20px] p-5 lg:p-6 shadow-bolso flex flex-col gap-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1 min-w-0">
            <span className="text-xs font-semibold text-on-surface-variant">
              Limite de {monthObj.label.toLowerCase()}
            </span>
            <p className="font-display text-[32px] lg:text-[36px] font-bold text-on-surface leading-tight tabular-nums truncate">
              {maskValue(
                over ? formatBRL(monthExpenses - limit) : formatBRL(remaining),
                hideBalances
              )}
            </p>
            <span className="text-xs text-on-surface-variant">
              {over
                ? 'acima do teto mensal definido'
                : monthObj.daysLeft > 0
                ? `disponíveis para os próximos ${monthObj.daysLeft} dias`
                : `saldo restante de ${monthObj.label.toLowerCase()}`}
            </span>
          </div>

          <span
            className={`text-xs font-semibold tabular-nums shrink-0 whitespace-nowrap pt-0.5 ${
              over ? 'text-error' : rawPct >= 80 ? 'text-secondary' : 'text-primary'
            }`}
          >
            {rawPct}% usado
          </span>
        </div>

        <div className="flex flex-col gap-2">
          <ProgressBar
            value={rawPct}
            label={`${rawPct}% do orçamento mensal utilizado`}
            tone={over ? 'danger' : rawPct >= 80 ? 'warning' : 'primary'}
            size="lg"
          />
          <div className="flex items-center justify-between gap-2 text-xs text-on-surface-variant tabular-nums">
            <span>Gasto: {maskValue(formatBRL(monthExpenses), hideBalances, true)}</span>
            <span>Teto: {maskValue(formatBRL(limit), hideBalances, true)}</span>
          </div>
        </div>
      </section>

      {/* Responsive 2-Column Split for Limits & Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-start">
        <section aria-label="Limites por categoria" className="lg:col-span-7 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-3">
              <h2 className="font-headline text-xl font-semibold text-on-surface">Limites</h2>
              <button
                type="button"
                onClick={() => onOpenAddPlan('budget')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Novo limite</span>
              </button>
            </div>

            <PeriodToggle value={period} onChange={setPeriod} ariaLabel="Período dos limites" />
          </div>

          <div className="flex flex-col gap-3">
            {budgets.length === 0 ? (
              <div className="bg-surface-container-lowest rounded-[20px] p-8 text-center shadow-bolso-soft flex flex-col items-center gap-2">
                <p className="text-sm font-semibold text-on-surface">Nenhum limite cadastrado</p>
                <button
                  type="button"
                  onClick={() => onOpenAddPlan('budget')}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  Criar primeiro orçamento
                </button>
              </div>
            ) : (
              budgets.map((budget) => {
                const cat = categories.find((c) => c.id === budget.categoryId);
                const fullSpent = spentByCategory.get(budget.categoryId) ?? 0;
                const divisor = period === 'semana' ? 4 : 1;
                const cap = budget.monthlyLimit / divisor;
                const spent = fullSpent / divisor;
                const rem = cap - spent;
                const rawItemPct = cap > 0 ? Math.round((spent / cap) * 100) : 0;
                const warn = rawItemPct >= 80 && rawItemPct < 100;
                const exceeded = rawItemPct >= 100;

                return (
                  <article
                    key={budget.id}
                    className="bg-surface-container-lowest rounded-[20px] p-4 shadow-bolso-soft flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-10 h-10 rounded-xl inline-flex items-center justify-center shrink-0 ${
                            warn || exceeded
                              ? 'bg-secondary-container text-on-secondary-container'
                              : cat?.id === 'moradia'
                              ? 'bg-surface-variant text-primary'
                              : 'bg-surface-container-low text-on-surface'
                          }`}
                        >
                          <CategoryIcon name={cat?.icon ?? 'category'} className="w-[18px] h-[18px]" />
                        </span>
                        <div className="flex flex-col min-w-0">
                          <h3 className="text-sm font-semibold text-on-surface truncate">
                            {cat?.name ?? 'Categoria'}
                          </h3>
                          <span
                            className={`text-xs tabular-nums ${
                              exceeded
                                ? 'text-error font-medium'
                                : warn
                                ? 'text-secondary font-medium'
                                : 'text-on-surface-variant'
                            }`}
                          >
                            {exceeded
                              ? `Excedeu ${maskValue(formatBRL(Math.abs(rem)), hideBalances, true)}`
                              : `Restam ${maskValue(formatBRL(rem), hideBalances, true)}`}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right flex flex-col">
                          <span className="text-sm font-semibold text-on-surface tabular-nums">
                            {maskValue(formatBRL(spent), hideBalances, true)}
                          </span>
                          <span className="text-xs text-on-surface-variant tabular-nums">
                            de {maskValue(formatBRL(cap), hideBalances, true)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteBudget(budget.id)}
                          aria-label={`Remover limite de ${cat?.name ?? 'categoria'}`}
                          className="w-8 h-8 rounded-full text-on-surface-variant/70 hover:text-error hover:bg-error-container/30 inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <ProgressBar
                      value={rawItemPct}
                      label={`${cat?.name ?? 'Categoria'}: ${rawItemPct}% do limite`}
                      tone={exceeded ? 'danger' : warn ? 'warning' : 'primary'}
                      size="sm"
                    />
                  </article>
                );
              })
            )}
          </div>
        </section>

        {/* Savings Goals */}
        <section aria-label="Metas de economia" className="lg:col-span-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-xl font-semibold text-on-surface">Metas</h2>
            <button
              type="button"
              onClick={() => onOpenAddPlan('goal')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Nova meta</span>
            </button>
          </div>

          <div className="flex flex-col gap-3">
            {goals.length === 0 ? (
              <div className="bg-surface-container-lowest rounded-[20px] p-8 text-center shadow-bolso-soft flex flex-col items-center gap-2">
                <p className="text-sm font-semibold text-on-surface">Nenhuma meta ativa</p>
                <button
                  type="button"
                  onClick={() => onOpenAddPlan('goal')}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  Criar primeira meta
                </button>
              </div>
            ) : (
              goals.map((goal) => {
                const rawGoalPct =
                  goal.targetAmount > 0
                    ? Math.round((goal.currentAmount / goal.targetAmount) * 100)
                    : 0;
                const done = goal.currentAmount >= goal.targetAmount;

                return (
                  <article
                    key={goal.id}
                    className="bg-surface-container-lowest rounded-[20px] p-4 shadow-bolso-soft flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-10 h-10 rounded-xl bg-surface-variant text-primary inline-flex items-center justify-center shrink-0">
                          <CategoryIcon name={goal.icon} className="w-[18px] h-[18px]" />
                        </span>
                        <div className="flex flex-col min-w-0">
                          <h3 className="text-sm font-semibold text-on-surface truncate">
                            {goal.name}
                          </h3>
                          <span className="text-xs text-on-surface-variant tabular-nums truncate">
                            {maskValue(formatBRL(goal.currentAmount), hideBalances, true)} de{' '}
                            {maskValue(formatBRL(goal.targetAmount), hideBalances, true)}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-primary tabular-nums shrink-0">
                        {rawGoalPct}%
                      </span>
                    </div>

                    <ProgressBar
                      value={rawGoalPct}
                      label={`${goal.name}: ${rawGoalPct}%`}
                      tone="primary"
                      size="sm"
                    />

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-xs text-on-surface-variant">
                        Prazo: {goal.deadlineLabel}
                      </span>
                      <div className="flex items-center gap-2">
                        {!done && (
                          <button
                            type="button"
                            onClick={() => {
                              setDepositGoalTarget(goal);
                              setDepositRaw(formatBRLInput(goal.monthlyContribution || 200));
                              setDepositError(null);
                            }}
                            className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                          >
                            + Aportar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteGoal(goal.id)}
                          aria-label={`Remover meta ${goal.name}`}
                          className="w-7 h-7 rounded-full text-on-surface-variant/70 hover:text-error hover:bg-error-container/30 inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>
      </div>

      <Modal
        open={depositGoalTarget !== null}
        title={depositGoalTarget ? `Aportar em ${depositGoalTarget.name}` : 'Novo aporte'}
        onClose={() => {
          setDepositError(null);
          setDepositGoalTarget(null);
        }}
      >
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface-variant">Valor do aporte</span>
            <div className="flex items-baseline gap-2 rounded-xl border border-outline-variant bg-surface px-4 py-3 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
              <span className="font-headline text-lg text-on-surface-variant">R$</span>
              <input
                type="text"
                inputMode="decimal"
                value={depositRaw}
                onChange={(e) => {
                  setDepositRaw(e.target.value);
                  if (depositError) setDepositError(null);
                }}
                className="w-full bg-transparent border-0 p-0 font-display text-2xl font-bold text-on-surface tabular-nums focus:outline-none"
              />
            </div>
            {depositError && <p className="text-xs font-medium text-error">{depositError}</p>}
          </label>
          <button
            type="button"
            onClick={handleConfirmDeposit}
            className="w-full py-3 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer"
          >
            Confirmar aporte
          </button>
        </div>
      </Modal>
    </div>
  );
}
