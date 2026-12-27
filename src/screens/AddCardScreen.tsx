import { FormEvent, useState } from 'react';
import { CreditCard as CreditCardIcon, Trash2 } from 'lucide-react';
import {
  FIELD_INPUT_CLASS,
  FIELD_INPUT_MONO_CLASS,
  FIELD_INPUT_NUM_CLASS,
  FIELD_SELECT_COMPACT_CLASS,
  FormFooter,
} from '../components/FormPrimitives';
import type { Account, CardBrand, CreditCard } from '../types/bolso';
import {
  formatBRL,
  formatBRLInput,
  formatDayWithMonthShort,
  getNextMonthKey,
  parseBRLInput,
  resolveFallbackAccountId,
  validatePositiveAmount,
} from '../utils/format';

const CLOSING_DAY_OPTIONS = [1, 5, 10, 15, 20, 25, 28, 29];
const DUE_DAY_OPTIONS = [5, 10, 12, 15, 20, 25];

function formatDayOptionLabel(day: number): string {
  if (day === 1) return 'Todo dia 1º';
  return `Todo dia ${String(day).padStart(2, '0')}`;
}

interface AddCardScreenProps {
  selectedMonth: string;
  editingCard?: CreditCard | null;
  canDelete?: boolean;
  accounts: Account[];
  getAccountBalance: (accountId: string) => number;
  onSave: (card: Omit<CreditCard, 'id'>, existingId?: string) => void;
  onDelete?: (cardId: string) => void;
}

export function AddCardScreen({
  selectedMonth,
  editingCard = null,
  canDelete = false,
  accounts,
  getAccountBalance,
  onSave,
  onDelete,
}: AddCardScreenProps) {
  const [name, setName] = useState(editingCard?.name ?? 'Cartão Inter');
  const [brand, setBrand] = useState<CardBrand>(editingCard?.brand ?? 'Mastercard');
  const [last4, setLast4] = useState(editingCard?.last4 ?? '5190');
  const [limitRaw, setLimitRaw] = useState(() =>
    editingCard ? formatBRLInput(editingCard.limit) : '3.500,00'
  );
  const [closingDay, setClosingDay] = useState(editingCard?.closingDay ?? 28);
  const [dueDay, setDueDay] = useState(editingCard?.dueDay ?? 5);
  const [debitAccountId, setDebitAccountId] = useState(() =>
    editingCard && accounts.some((a) => a.id === editingCard.debitAccountId)
      ? editingCard.debitAccountId
      : resolveFallbackAccountId(accounts)
  );
  const [error, setError] = useState<string | null>(null);

  const parsedLimit = parseBRLInput(limitRaw);

  const closingDayOptions = CLOSING_DAY_OPTIONS.includes(closingDay)
    ? CLOSING_DAY_OPTIONS
    : [...CLOSING_DAY_OPTIONS, closingDay].sort((a, b) => a - b);
  const dueDayOptions = DUE_DAY_OPTIONS.includes(dueDay)
    ? DUE_DAY_OPTIONS
    : [...DUE_DAY_OPTIONS, dueDay].sort((a, b) => a - b);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const { value: validLimit, error: limitError } = validatePositiveAmount(
      limitRaw,
      'Informe um limite maior que zero.'
    );
    if (limitError) {
      setError(limitError);
      return;
    }
    setError(null);
    const digits = last4.replace(/\D/g, '').padStart(4, '0').slice(-4);
    const nextClosingLabel =
      editingCard && editingCard.closingDay === closingDay
        ? editingCard.closingLabel
        : formatDayWithMonthShort(closingDay, selectedMonth);
    const nextDueLabel =
      editingCard && editingCard.dueDay === dueDay
        ? editingCard.dueLabel
        : formatDayWithMonthShort(dueDay, getNextMonthKey(selectedMonth));

    onSave(
      {
        name: name.trim() || 'Novo cartão',
        brand,
        last4: digits,
        limit: validLimit,
        closingDay,
        dueDay,
        debitAccountId: accounts.some((a) => a.id === debitAccountId)
          ? debitAccountId
          : resolveFallbackAccountId(accounts),
        closingLabel: nextClosingLabel,
        dueLabel: nextDueLabel,
        previousBalance: editingCard?.previousBalance ?? 0,
        paidInvoiceMonths: editingCard?.paidInvoiceMonths ?? [],
        colorVariant: editingCard?.colorVariant ?? 'primary',
      },
      editingCard?.id
    );
  };

  return (
    <form onSubmit={handleSubmit} className="px-5 lg:px-8 pb-32 flex flex-col gap-6">
      {/* Live Card Preview */}
      <section
        aria-label="Pré-visualização do cartão"
        className="bg-primary text-on-primary rounded-[20px] p-5 lg:p-6 shadow-bolso-primary flex flex-col justify-between gap-7"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <CreditCardIcon className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="text-base font-semibold truncate">
              {name.trim() || 'Novo cartão'}
            </span>
          </div>
          <span className="text-xs font-semibold opacity-90 shrink-0">{brand}</span>
        </div>

        <div className="flex items-end justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-xs opacity-80">Limite total</span>
            <span className="font-headline text-xl font-semibold tabular-nums">
              {formatBRL(parsedLimit)}
            </span>
          </div>
          <span className="font-mono text-sm tabular-nums opacity-90">
            •••• {(last4.replace(/\D/g, '') || '0000').slice(0, 4)}
          </span>
        </div>
      </section>

      {/* Card Form */}
      <section
        aria-label="Dados do cartão"
        className="bg-surface-container-lowest rounded-[20px] p-5 lg:p-6 shadow-bolso flex flex-col gap-5"
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="card-name" className="text-xs font-semibold text-on-surface">
            Nome ou apelido do cartão
          </label>
          <input
            id="card-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Nubank, Inter, Itaú..."
            className={FIELD_INPUT_CLASS}
          />
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-on-surface">Bandeira</span>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Selecionar bandeira">
            {(['Mastercard', 'Visa', 'Elo'] as CardBrand[]).map((item) => {
              const active = brand === item;
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setBrand(item)}
                  className={`py-2.5 px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="card-digits" className="text-xs font-semibold text-on-surface">
              Últimos 4 dígitos
            </label>
            <input
              id="card-digits"
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={last4}
              onChange={(e) => setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="0000"
              className={FIELD_INPUT_MONO_CLASS}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="card-limit" className="text-xs font-semibold text-on-surface">
              Limite (R$)
            </label>
            <input
              id="card-limit"
              type="text"
              inputMode="decimal"
              value={limitRaw}
              onChange={(e) => {
                setLimitRaw(e.target.value);
                if (error) setError(null);
              }}
              placeholder="0,00"
              className={FIELD_INPUT_NUM_CLASS}
            />
            {error && <p className="text-xs font-medium text-error">{error}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="card-close" className="text-xs font-semibold text-on-surface">
              Dia de fechamento
            </label>
            <select
              id="card-close"
              value={closingDay}
              onChange={(e) => setClosingDay(Number(e.target.value))}
              className={FIELD_SELECT_COMPACT_CLASS}
            >
              {closingDayOptions.map((day) => (
                <option key={day} value={day}>
                  {formatDayOptionLabel(day)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="card-due" className="text-xs font-semibold text-on-surface">
              Dia de vencimento
            </label>
            <select
              id="card-due"
              value={dueDay}
              onChange={(e) => setDueDay(Number(e.target.value))}
              className={FIELD_SELECT_COMPACT_CLASS}
            >
              {dueDayOptions.map((day) => (
                <option key={day} value={day}>
                  {formatDayOptionLabel(day)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="card-account" className="text-xs font-semibold text-on-surface">
            Conta para débito da fatura
          </label>
          <select
            id="card-account"
            value={debitAccountId}
            onChange={(e) => setDebitAccountId(e.target.value)}
            className={FIELD_INPUT_CLASS}
          >
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name} (Saldo: {formatBRL(getAccountBalance(acc.id))})
              </option>
            ))}
          </select>
        </div>

        {editingCard && canDelete && onDelete && (
          <button
            type="button"
            onClick={() => onDelete(editingCard.id)}
            className="mt-1 inline-flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-error hover:underline cursor-pointer"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Excluir este cartão</span>
          </button>
        )}
      </section>

      <FormFooter label={editingCard ? 'Salvar alterações' : 'Salvar cartão'} />
    </form>
  );
}
