import { FormEvent, useState } from 'react';
import { CreditCard as CreditCardIcon } from 'lucide-react';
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
  formatDayWithMonthShort,
  getNextMonthKey,
  parseBRLInput,
  resolveFallbackAccountId,
  validatePositiveAmount,
} from '../utils/format';

interface AddCardScreenProps {
  selectedMonth: string;
  accounts: Account[];
  getAccountBalance: (accountId: string) => number;
  onSave: (card: Omit<CreditCard, 'id'>) => void;
}

export function AddCardScreen({
  selectedMonth,
  accounts,
  getAccountBalance,
  onSave,
}: AddCardScreenProps) {
  const [name, setName] = useState('Cartão Inter');
  const [brand, setBrand] = useState<CardBrand>('Mastercard');
  const [last4, setLast4] = useState('5190');
  const [limitRaw, setLimitRaw] = useState('3.500,00');
  const [closingDay, setClosingDay] = useState(28);
  const [dueDay, setDueDay] = useState(5);
  const [debitAccountId, setDebitAccountId] = useState(() => resolveFallbackAccountId(accounts));
  const [error, setError] = useState<string | null>(null);

  const parsedLimit = parseBRLInput(limitRaw);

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
    onSave({
      name: name.trim() || 'Novo cartão',
      brand,
      last4: digits,
      limit: validLimit,
      closingDay,
      dueDay,
      debitAccountId: accounts.some((a) => a.id === debitAccountId)
        ? debitAccountId
        : resolveFallbackAccountId(accounts),
      closingLabel: formatDayWithMonthShort(closingDay, selectedMonth),
      dueLabel: formatDayWithMonthShort(dueDay, getNextMonthKey(selectedMonth)),
      previousBalance: 0,
      paidInvoiceMonths: [],
      colorVariant: 'primary',
    });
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
              <option value={25}>Todo dia 25</option>
              <option value={28}>Todo dia 28</option>
              <option value={1}>Todo dia 1º</option>
              <option value={5}>Todo dia 05</option>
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
              <option value={5}>Todo dia 05</option>
              <option value={10}>Todo dia 10</option>
              <option value={12}>Todo dia 12</option>
              <option value={15}>Todo dia 15</option>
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
      </section>

      <FormFooter label="Salvar cartão" />
    </form>
  );
}
