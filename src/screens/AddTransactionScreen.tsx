import { FormEvent, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  CurrencyHeroInput,
  FIELD_INPUT_CLASS,
  FormFooter,
} from '../components/FormPrimitives';
import { CategoryIcon } from '../components/Icons';
import { Switch } from '../components/Modal';
import {
  TransactionDateMode,
  TransactionScheduleAndSource,
} from '../components/TransactionScheduleAndSource';
import type { Account, Category, CreditCard, Transaction, TransactionType } from '../types/bolso';
import {
  formatBRLInput,
  getCurrentTimeHHMM,
  getTodayIsoDate,
  getYesterdayIsoDate,
  parseSourceKey,
  resolveFallbackAccountId,
  validatePositiveAmount,
} from '../utils/format';

interface AddTransactionScreenProps {
  initialType: TransactionType;
  editingTransaction: Transaction | null;
  categories: Category[];
  accounts: Account[];
  cards: CreditCard[];
  onSave: (tx: Omit<Transaction, 'id'>, existingId?: string) => void;
  onDelete?: (txId: string) => void;
}

export function AddTransactionScreen({
  initialType,
  editingTransaction,
  categories,
  accounts,
  cards,
  onSave,
  onDelete,
}: AddTransactionScreenProps) {
  const [type, setType] = useState<TransactionType>(editingTransaction?.type ?? initialType);
  const [amountRaw, setAmountRaw] = useState(
    editingTransaction ? formatBRLInput(editingTransaction.amount) : '64,90'
  );
  const [description, setDescription] = useState(editingTransaction?.description ?? '');

  const defaultCatForType = (t: TransactionType) => {
    if (t === 'receita') return 'receita';
    return 'alimentacao';
  };

  const [categoryId, setCategoryId] = useState<string>(
    editingTransaction?.categoryId ?? defaultCatForType(initialType)
  );
  const [todayIso] = useState(() => getTodayIsoDate());
  const [yesterdayIso] = useState(() => getYesterdayIsoDate());
  const [dateMode, setDateMode] = useState<TransactionDateMode>(() => {
    if (!editingTransaction) return 'hoje';
    if (editingTransaction.date === todayIso) return 'hoje';
    if (editingTransaction.date === yesterdayIso) return 'ontem';
    return 'outro';
  });
  const [customDate, setCustomDate] = useState(editingTransaction?.date ?? todayIso);

  const [selectedSource, setSelectedSource] = useState<string>(() => {
    if (editingTransaction) {
      return `${editingTransaction.accountKind}:${editingTransaction.accountId}`;
    }
    return `account:${resolveFallbackAccountId(accounts)}`;
  });
  const [destinationAccountId, setDestinationAccountId] = useState<string>(
    editingTransaction?.destinationAccountId ?? accounts[1]?.id ?? accounts[0]?.id ?? ''
  );
  const [recurring, setRecurring] = useState(editingTransaction?.recurring ?? false);
  const [hasDueDate, setHasDueDate] = useState(Boolean(editingTransaction?.dueDate));
  const [dueDate, setDueDate] = useState(editingTransaction?.dueDate ?? todayIso);
  const [isPaid, setIsPaid] = useState(editingTransaction?.isPaid ?? false);
  const [error, setError] = useState<string | null>(null);

  const availableCategories = categories.filter((c) => {
    if (type === 'receita') return c.type === 'receita';
    return c.type === 'despesa';
  });

  const handleTypeChange = (next: TransactionType) => {
    setType(next);
    setError(null);
    if (next === 'receita') {
      const firstIncome = categories.find((c) => c.type === 'receita')?.id ?? 'receita';
      setCategoryId(firstIncome);
      if (selectedSource.startsWith('card:')) {
        setSelectedSource(`account:${resolveFallbackAccountId(accounts)}`);
      }
    } else if (next === 'despesa') {
      const currentIsExpense = categories.some((c) => c.id === categoryId && c.type === 'despesa');
      if (!currentIsExpense) {
        const firstExpense =
          categories.find((c) => c.id === 'alimentacao')?.id ??
          categories.find((c) => c.type === 'despesa')?.id ??
          'outros';
        setCategoryId(firstExpense);
      }
    } else if (next === 'transferencia') {
      const fallbackSourceId = resolveFallbackAccountId(accounts);
      const nextSourceId = selectedSource.startsWith('account:')
        ? selectedSource.split(':')[1]
        : fallbackSourceId;
      setSelectedSource(`account:${nextSourceId}`);
      if (destinationAccountId === nextSourceId && accounts.length > 1) {
        const other = accounts.find((a) => a.id !== nextSourceId);
        if (other) setDestinationAccountId(other.id);
      }
    }
  };

  const badgeLabel =
    type === 'despesa' ? 'Saída' : type === 'receita' ? 'Entrada' : 'Entre contas';
  const badgeColor =
    type === 'despesa'
      ? 'text-secondary'
      : type === 'receita'
      ? 'text-primary'
      : 'text-on-surface-variant';
  const submitLabel = editingTransaction
    ? 'Salvar alterações'
    : type === 'despesa'
    ? 'Registrar despesa'
    : type === 'receita'
    ? 'Registrar receita'
    : 'Registrar transferência';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const { value: parsedAmount, error: amountError } = validatePositiveAmount(amountRaw);
    if (amountError) {
      setError(amountError);
      return;
    }

    const finalDesc =
      description.trim() ||
      (type === 'receita'
        ? 'Nova receita'
        : type === 'transferencia'
        ? 'Transferência entre contas'
        : 'Nova despesa');

    const { kind: rawKind, id: rawSourceId } = parseSourceKey(selectedSource);
    const kind: 'account' | 'card' = type === 'despesa' ? rawKind : 'account';
    const sourceId =
      kind === 'account' && accounts.some((a) => a.id === rawSourceId)
        ? rawSourceId
        : kind === 'card' && cards.some((c) => c.id === rawSourceId)
        ? rawSourceId
        : accounts[0]?.id ?? rawSourceId;

    if (type === 'transferencia') {
      if (accounts.length < 2) {
        setError('Cadastre ao menos duas contas para registrar uma transferência.');
        return;
      }
      if (!destinationAccountId || destinationAccountId === sourceId) {
        setError('Escolha uma conta de destino diferente da origem.');
        return;
      }
    }

    const finalDate =
      dateMode === 'hoje'
        ? getTodayIsoDate()
        : dateMode === 'ontem'
        ? getYesterdayIsoDate()
        : customDate || getTodayIsoDate();

    const methodLabel =
      type === 'transferencia'
        ? 'Transferência'
        : editingTransaction?.isInvoicePayment
        ? editingTransaction.paymentMethodLabel
        : kind === 'card'
        ? 'Cartão'
        : recurring
        ? 'Recorrente'
        : 'Pix';

    const validCategoryId =
      type === 'transferencia'
        ? 'outros'
        : availableCategories.some((c) => c.id === categoryId)
        ? categoryId
        : availableCategories[0]?.id ?? 'outros';

    setError(null);
    onSave(
      {
        type,
        amount: parsedAmount,
        description: finalDesc,
        categoryId: validCategoryId,
        date: finalDate,
        time: editingTransaction?.time ?? getCurrentTimeHHMM(),
        accountId: sourceId,
        accountKind: kind,
        destinationAccountId: type === 'transferencia' ? destinationAccountId : undefined,
        paymentMethodLabel: methodLabel,
        recurring,
        iconOverride: editingTransaction?.iconOverride,
        installmentLabel: editingTransaction?.installmentLabel,
        paidInvoiceMonth: editingTransaction?.paidInvoiceMonth,
        isInvoicePayment: editingTransaction?.isInvoicePayment,
        paidCardId: editingTransaction?.paidCardId,
        dueDate:
          type === 'despesa' && !editingTransaction?.isInvoicePayment && hasDueDate && dueDate
            ? dueDate
            : undefined,
        isPaid:
          type === 'despesa' && !editingTransaction?.isInvoicePayment && hasDueDate && dueDate
            ? isPaid
            : undefined,
      },
      editingTransaction?.id
    );
  };

  return (
    <form onSubmit={handleSubmit} className="px-5 lg:px-8 pb-32 flex flex-col gap-6">
      {/* Segmented Type Selector */}
      <div
        className="grid grid-cols-3 gap-1 bg-surface-container-low p-1 rounded-full"
        role="group"
        aria-label="Tipo de transação"
      >
        {(
          [
            { id: 'despesa', label: 'Despesa', activeClass: 'bg-secondary text-on-secondary' },
            { id: 'receita', label: 'Receita', activeClass: 'bg-primary text-on-primary' },
            { id: 'transferencia', label: 'Transferir', activeClass: 'bg-primary text-on-primary' },
          ] as const
        ).map((item) => {
          const active = type === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => handleTypeChange(item.id)}
              className={`py-2.5 px-2 rounded-full text-xs font-semibold transition-colors text-center whitespace-nowrap cursor-pointer ${
                active
                  ? item.activeClass
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <CurrencyHeroInput
        id="tx-amount"
        sectionLabel="Valor da transação"
        label="Valor"
        badgeText={badgeLabel}
        badgeClassName={badgeColor}
        value={amountRaw}
        onChange={(next) => {
          setAmountRaw(next);
          if (error) setError(null);
        }}
        inputAriaLabel="Valor em reais"
        error={error}
      />

      {/* Form Details */}
      <section
        aria-label="Detalhes do lançamento"
        className="bg-surface-container-lowest rounded-[20px] p-5 lg:p-6 shadow-bolso flex flex-col gap-5"
      >
        {/* Description */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="tx-desc" className="text-xs font-semibold text-on-surface">
            Descrição
          </label>
          <input
            id="tx-desc"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ex.: Padaria, Mercado, Transporte..."
            className={FIELD_INPUT_CLASS}
          />
        </div>

        {/* Category Grid */}
        {type !== 'transferencia' && (
          <div className="flex flex-col gap-2.5">
            <span className="text-xs font-semibold text-on-surface">Categoria</span>
            <div className="grid grid-cols-3 gap-2.5" role="group" aria-label="Selecionar categoria">
              {availableCategories.map((cat) => {
                const active = categoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategoryId(cat.id)}
                    className={`flex flex-col items-center justify-center gap-1.5 px-2 py-3 rounded-2xl transition-colors cursor-pointer ${
                      active
                        ? 'bg-surface-variant text-primary ring-2 ring-primary'
                        : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                    }`}
                  >
                    <CategoryIcon name={cat.icon} className="w-5 h-5" />
                    <span className="text-xs font-medium truncate max-w-full">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <TransactionScheduleAndSource
          type={type}
          dateMode={dateMode}
          customDate={customDate}
          selectedSource={selectedSource}
          destinationAccountId={destinationAccountId}
          accounts={accounts}
          cards={cards}
          onChangeDateMode={setDateMode}
          onChangeCustomDate={setCustomDate}
          onChangeSource={setSelectedSource}
          onChangeDestinationAccount={setDestinationAccountId}
        />

        {/* Recurring Toggle */}
        <div className="flex items-center justify-between gap-4 pt-1">
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-on-surface">Transação fixa mensal</span>
            <span className="text-xs text-on-surface-variant">
              Repetir nos próximos meses automaticamente
            </span>
          </div>
          <Switch
            checked={recurring}
            onChange={setRecurring}
            label="Ativar transação fixa mensal"
          />
        </div>

        {/* Due Date / Payable Bill Tracking */}
        {type === 'despesa' && !editingTransaction?.isInvoicePayment && (
          <div className="flex flex-col gap-3 pt-2 border-t border-surface-container">
            <div className="flex items-center justify-between gap-4">
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-on-surface">Agendar vencimento</span>
                <span className="text-xs text-on-surface-variant">
                  Receber alerta de vencimento ou atraso
                </span>
              </div>
              <Switch
                checked={hasDueDate}
                onChange={setHasDueDate}
                label="Agendar vencimento da despesa"
              />
            </div>

            {hasDueDate && (
              <div className="flex flex-col gap-3 bg-surface-container-low rounded-2xl p-3.5">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="tx-due-date" className="text-xs font-semibold text-on-surface">
                    Data de vencimento
                  </label>
                  <input
                    id="tx-due-date"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className={FIELD_INPUT_CLASS}
                  />
                </div>

                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-semibold text-on-surface">
                    {isPaid ? 'Conta já paga' : 'Conta pendente'}
                  </span>
                  <Switch
                    checked={isPaid}
                    onChange={setIsPaid}
                    label="Marcar conta como paga"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Delete Button in Edit Mode */}
        {editingTransaction && onDelete && (
          <button
            type="button"
            onClick={() => onDelete(editingTransaction.id)}
            className="mt-2 inline-flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-error hover:underline cursor-pointer"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Excluir este lançamento</span>
          </button>
        )}
      </section>

      <FormFooter label={submitLabel} />
    </form>
  );
}
