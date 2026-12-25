import { FormEvent, useState } from 'react';
import {
  CurrencyHeroInput,
  FIELD_INPUT_CLASS,
  FIELD_INPUT_NUM_CLASS,
  FormFooter,
} from '../components/FormPrimitives';
import { Switch } from '../components/Modal';
import type { Account, Budget, Category, Goal } from '../types/bolso';
import {
  formatBRL,
  parseBRLInput,
  resolveFallbackAccountId,
  validatePositiveAmount,
} from '../utils/format';

interface AddPlanScreenProps {
  initialMode: 'budget' | 'goal';
  categories: Category[];
  accounts: Account[];
  onSaveBudget: (budget: Omit<Budget, 'id'>) => void;
  onSaveGoal: (goal: Omit<Goal, 'id'>) => void;
}

export function AddPlanScreen({
  initialMode,
  categories,
  accounts,
  onSaveBudget,
  onSaveGoal,
}: AddPlanScreenProps) {
  const [mode, setMode] = useState<'budget' | 'goal'>(initialMode);

  const expenseCategories = categories.filter((c) => c.type === 'despesa');
  const [amountRaw, setAmountRaw] = useState(initialMode === 'goal' ? '5.000,00' : '650,00');

  // Budget state
  const [categoryId, setCategoryId] = useState(expenseCategories[0]?.id ?? 'alimentacao');
  const [repeatMonthly, setRepeatMonthly] = useState(true);
  const [alertAt80, setAlertAt80] = useState(true);

  // Goal state
  const [goalName, setGoalName] = useState('Notebook novo');
  const [deadlineLabel, setDeadlineLabel] = useState('Dez 2027');
  const [monthlyRaw, setMonthlyRaw] = useState('420,00');
  const [goalAccountId, setGoalAccountId] = useState(
    () => accounts.find((a) => a.type === 'Poupança')?.id ?? resolveFallbackAccountId(accounts)
  );
  const [error, setError] = useState<string | null>(null);

  const parsedAmount = parseBRLInput(amountRaw);
  const parsedMonthly = parseBRLInput(monthlyRaw);
  const estMonths =
    parsedAmount > 0 && parsedMonthly > 0 ? Math.ceil(parsedAmount / parsedMonthly) : 0;

  const switchMode = (next: 'budget' | 'goal') => {
    setMode(next);
    setError(null);
    setAmountRaw(next === 'goal' ? '5.000,00' : '650,00');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const { value: validAmount, error: amountError } = validatePositiveAmount(amountRaw);
    if (amountError) {
      setError(amountError);
      return;
    }
    setError(null);
    if (mode === 'budget') {
      onSaveBudget({
        categoryId: expenseCategories.some((c) => c.id === categoryId)
          ? categoryId
          : expenseCategories[0]?.id ?? 'alimentacao',
        monthlyLimit: validAmount,
        repeatMonthly,
        alertAt80,
      });
    } else {
      onSaveGoal({
        name: goalName.trim() || 'Nova meta',
        targetAmount: validAmount,
        currentAmount: 0,
        deadlineLabel: deadlineLabel.trim() || 'Dez 2027',
        monthlyContribution: parsedMonthly > 0 ? parsedMonthly : 200,
        accountId: accounts.some((a) => a.id === goalAccountId)
          ? goalAccountId
          : resolveFallbackAccountId(accounts),
        icon: 'favorite',
      });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="px-5 lg:px-8 pb-32 flex flex-col gap-6">
      {/* Segmented Mode Selector */}
      <div
        className="bg-surface-container-low rounded-2xl p-1 grid grid-cols-2 gap-1"
        role="tablist"
        aria-label="Tipo de planejamento"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'budget'}
          onClick={() => switchMode('budget')}
          className={`py-3 px-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            mode === 'budget'
              ? 'bg-surface-container-lowest text-on-surface shadow-bolso-soft'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          Orçamento mensal
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'goal'}
          onClick={() => switchMode('goal')}
          className={`py-3 px-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            mode === 'goal'
              ? 'bg-surface-container-lowest text-on-surface shadow-bolso-soft'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          Meta de economia
        </button>
      </div>

      <CurrencyHeroInput
        id="plan-amount"
        sectionLabel="Valor do planejamento"
        label={mode === 'budget' ? 'Limite mensal' : 'Valor da meta'}
        badgeText={mode === 'budget' ? 'Orçamento' : 'Meta'}
        value={amountRaw}
        onChange={(next) => {
          setAmountRaw(next);
          if (error) setError(null);
        }}
        inputAriaLabel="Valor em reais"
        error={error}
        footer={
          <p className="text-xs text-on-surface-variant tabular-nums">
            {mode === 'budget'
              ? `Lembrete de 80% em ${formatBRL(parsedAmount * 0.8)}`
              : estMonths > 0
              ? `Com ${formatBRL(parsedMonthly)}/mês você atinge este valor em ${estMonths} ${estMonths === 1 ? 'mês' : 'meses'}`
              : 'Defina um aporte mensal para estimar o prazo'}
          </p>
        }
      />

      {/* Budget Fields */}
      {mode === 'budget' ? (
        <section
          aria-label="Detalhes do orçamento"
          className="bg-surface-container-lowest rounded-[20px] p-5 lg:p-6 shadow-bolso flex flex-col gap-5"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="budget-category" className="text-xs font-semibold text-on-surface">
              Categoria
            </label>
            <select
              id="budget-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className={FIELD_INPUT_CLASS}
            >
              {expenseCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-on-surface">Repetir todo mês</span>
              <span className="text-xs text-on-surface-variant">
                Renovar este limite automaticamente no dia 1
              </span>
            </div>
            <Switch
              checked={repeatMonthly}
              onChange={setRepeatMonthly}
              label="Repetir todo mês"
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-on-surface">Avisar ao atingir 80%</span>
              <span className="text-xs text-on-surface-variant tabular-nums">
                Destacar quando o gasto chegar a {formatBRL(parsedAmount * 0.8)}
              </span>
            </div>
            <Switch
              checked={alertAt80}
              onChange={setAlertAt80}
              label="Avisar ao atingir 80%"
            />
          </div>
        </section>
      ) : (
        /* Goal Fields */
        <section
          aria-label="Detalhes da meta de economia"
          className="bg-surface-container-lowest rounded-[20px] p-5 lg:p-6 shadow-bolso flex flex-col gap-5"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="goal-name" className="text-xs font-semibold text-on-surface">
              Nome da meta
            </label>
            <input
              id="goal-name"
              type="text"
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
              placeholder="Ex.: Viagem, Reserva, Notebook..."
              className={FIELD_INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="goal-deadline" className="text-xs font-semibold text-on-surface">
                Prazo alvo
              </label>
              <input
                id="goal-deadline"
                type="text"
                value={deadlineLabel}
                onChange={(e) => setDeadlineLabel(e.target.value)}
                className={FIELD_INPUT_NUM_CLASS}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="goal-monthly" className="text-xs font-semibold text-on-surface">
                Aporte mensal (R$)
              </label>
              <input
                id="goal-monthly"
                type="text"
                inputMode="decimal"
                value={monthlyRaw}
                onChange={(e) => setMonthlyRaw(e.target.value)}
                className={FIELD_INPUT_NUM_CLASS}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="goal-account" className="text-xs font-semibold text-on-surface">
              Guardar em
            </label>
            <select
              id="goal-account"
              value={goalAccountId}
              onChange={(e) => setGoalAccountId(e.target.value)}
              className={FIELD_INPUT_CLASS}
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name}
                </option>
              ))}
            </select>
          </div>
        </section>
      )}

      <FormFooter label={mode === 'budget' ? 'Salvar orçamento' : 'Salvar meta'} />
    </form>
  );
}
