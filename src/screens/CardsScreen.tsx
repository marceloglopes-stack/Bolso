import { useMemo, useState } from 'react';
import { Banknote, CheckCircle2, CreditCard as CreditCardIcon, Pencil, Plus } from 'lucide-react';
import { FIELD_INPUT_CLASS } from '../components/FormPrimitives';
import { Modal } from '../components/Modal';
import { ProgressBar } from '../components/ProgressBar';
import { ScreenHeader } from '../components/ScreenHeader';
import { TransactionRow } from '../components/TransactionRow';
import type { Account, Category, CreditCard, MonthOption, Transaction } from '../types/bolso';
import { computeCardInvoiceStats } from '../utils/finance';
import {
  formatBRL,
  formatShortDate,
  isAllMonths,
  maskValue,
  resolveConcreteMonthKey,
  resolveFallbackAccountId,
} from '../utils/format';

interface CardsScreenProps {
  selectedMonth: string;
  availableMonths: MonthOption[];
  onSelectMonth: (monthKey: string) => void;
  hideBalances: boolean;
  onToggleHideBalances: () => void;
  cards: CreditCard[];
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  getAccountBalance: (accountId: string) => number;
  onPayInvoice: (cardId: string, accountId: string, amount: number, monthKey: string) => void;
  onOpenAddCard: () => void;
  onEditCard: (card: CreditCard) => void;
  onSelectTransaction: (tx: Transaction) => void;
  onOpenSettings: () => void;
  initialCardId?: string | null;
}

export function CardsScreen({
  selectedMonth,
  availableMonths,
  onSelectMonth,
  hideBalances,
  onToggleHideBalances,
  cards,
  accounts,
  categories,
  transactions,
  getAccountBalance,
  onPayInvoice,
  onOpenAddCard,
  onEditCard,
  onSelectTransaction,
  onOpenSettings,
  initialCardId,
}: CardsScreenProps) {
  const [selectedCardId, setSelectedCardId] = useState<string>(
    initialCardId && cards.some((c) => c.id === initialCardId)
      ? initialCardId
      : cards[0]?.id ?? ''
  );
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [debitAccountId, setDebitAccountId] = useState<string>(() =>
    resolveFallbackAccountId(accounts)
  );

  const isAll = isAllMonths(selectedMonth);
  const activeCard = cards.find((c) => c.id === selectedCardId) ?? cards[0];

  const cardStats = useMemo(() => {
    const map = new Map<
      string,
      { invoiceTotal: number; isPaid: boolean; items: Transaction[] }
    >();
    for (const card of cards) {
      map.set(card.id, computeCardInvoiceStats(card, transactions, selectedMonth));
    }
    return map;
  }, [cards, transactions, selectedMonth]);

  const activeStats = activeCard ? cardStats.get(activeCard.id) : undefined;
  const availableLimit = activeCard
    ? Math.max(0, activeCard.limit - (activeStats?.invoiceTotal ?? 0))
    : 0;
  const usedPct =
    activeCard && activeCard.limit > 0
      ? Math.min(Math.round(((activeStats?.invoiceTotal ?? 0) / activeCard.limit) * 100), 100)
      : 0;

  const getCategory = (id: string) => categories.find((c) => c.id === id);

  const resolveCardDebitAccount = (card: CreditCard) =>
    accounts.some((a) => a.id === card.debitAccountId)
      ? card.debitAccountId
      : accounts[0]?.id ?? '';

  return (
    <div className="px-5 lg:px-8 pt-6 pb-28 lg:pb-12 flex flex-col gap-6 lg:gap-7">
      <ScreenHeader
        eyebrow="Crédito"
        title="Cartões"
        selectedMonth={selectedMonth}
        availableMonths={availableMonths}
        onSelectMonth={onSelectMonth}
        hideBalances={hideBalances}
        onToggleHideBalances={onToggleHideBalances}
        onOpenSettings={onOpenSettings}
      />

      {/* Card Selector Grid */}
      <section aria-label="Seus cartões" className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-on-surface-variant">
            {cards.length === 1 ? '1 cartão ativo' : `${cards.length} cartões ativos`}
          </span>
          <button
            type="button"
            onClick={onOpenAddCard}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Novo cartão</span>
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 items-stretch">
          {cards.map((card) => {
            const active = activeCard?.id === card.id;
            const stats = cardStats.get(card.id);
            return (
              <button
                key={card.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSelectedCardId(card.id);
                  setDebitAccountId(resolveCardDebitAccount(card));
                }}
                className={`h-full rounded-[20px] p-4 flex flex-col justify-between gap-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
                  active
                    ? 'bg-primary text-on-primary shadow-bolso-primary'
                    : 'bg-surface-container-lowest text-on-surface shadow-bolso-soft hover:bg-surface-container-low'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <CreditCardIcon
                    className={`w-5 h-5 shrink-0 ${
                      active ? 'text-on-primary' : 'text-on-surface-variant'
                    }`}
                    aria-hidden="true"
                  />
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      active ? 'text-on-primary/90' : 'text-on-surface-variant'
                    }`}
                  >
                    •• {card.last4}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span
                    className={`text-xs font-semibold truncate ${
                      active ? 'text-on-primary/90' : 'text-on-surface-variant'
                    }`}
                  >
                    {card.name}
                  </span>
                  <span className="text-base font-semibold tabular-nums truncate">
                    {maskValue(formatBRL(stats?.invoiceTotal ?? 0), hideBalances, true)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {activeCard && activeStats && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-start">
          {/* Active Invoice Detail Card */}
          <section
            aria-label="Detalhes da fatura"
            className="lg:col-span-6 bg-surface-container-lowest rounded-[20px] p-5 lg:p-6 shadow-bolso flex flex-col gap-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-xs font-semibold text-on-surface-variant">
                  {isAll ? 'Faturas em aberto' : 'Fatura atual'} · {activeCard.name} ·{' '}
                  {activeCard.brand}
                </span>
                <p className="font-display text-[32px] lg:text-[36px] font-bold text-on-surface leading-tight tabular-nums truncate">
                  {maskValue(formatBRL(activeStats.invoiceTotal), hideBalances)}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap pt-0.5 ${
                    activeStats.isPaid ? 'text-primary' : 'text-secondary'
                  }`}
                >
                  {activeStats.isPaid && <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
                  <span>{activeStats.isPaid ? 'Paga' : 'Aberta'}</span>
                </span>
                <button
                  type="button"
                  onClick={() => onEditCard(activeCard)}
                  aria-label={`Editar cartão ${activeCard.name}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Editar</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <ProgressBar value={usedPct} label="Uso do limite do cartão" size="md" />
              <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                <span className="text-primary font-medium">
                  Disponível: {maskValue(formatBRL(availableLimit), hideBalances, true)}
                </span>
                <span className="text-on-surface-variant">
                  Limite: {maskValue(formatBRL(activeCard.limit), hideBalances, true)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-surface-container-low rounded-2xl p-3.5 flex flex-col gap-0.5">
                <span className="text-xs text-on-surface-variant">Fechamento</span>
                <span className="text-sm font-semibold text-on-surface">
                  {activeCard.closingLabel}
                </span>
              </div>
              <div className="bg-surface-container-low rounded-2xl p-3.5 flex flex-col gap-0.5">
                <span className="text-xs text-on-surface-variant">Vencimento</span>
                <span className="text-sm font-semibold text-on-surface">
                  {activeCard.dueLabel}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={isAll || activeStats.isPaid || activeStats.invoiceTotal <= 0}
                onClick={() => {
                  setDebitAccountId(resolveCardDebitAccount(activeCard));
                  setPayModalOpen(true);
                }}
                className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  isAll || activeStats.isPaid || activeStats.invoiceTotal <= 0
                    ? 'bg-surface-container-low text-on-surface-variant cursor-not-allowed'
                    : 'bg-primary text-on-primary hover:bg-primary-container active:scale-[0.99] cursor-pointer'
                }`}
              >
                {activeStats.isPaid ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>{isAll ? 'Nenhuma fatura em aberto' : 'Fatura paga'}</span>
                  </>
                ) : (
                  <>
                    <Banknote className="w-4 h-4" aria-hidden="true" />
                    <span>Pagar fatura</span>
                  </>
                )}
              </button>
              {isAll && !activeStats.isPaid && (
                <p className="text-xs text-center text-on-surface-variant">
                  Selecione um mês específico no topo para pagar uma fatura.
                </p>
              )}
            </div>
          </section>

          {/* Invoice Purchases */}
          <section aria-label="Compras na fatura" className="lg:col-span-6 flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-xl font-semibold text-on-surface">
                Compras na fatura
              </h2>
              <span className="text-xs font-semibold text-on-surface-variant tabular-nums">
                {activeStats.items.length === 1
                  ? '1 compra'
                  : `${activeStats.items.length} compras`}
              </span>
            </div>

            <div className="bg-surface-container-lowest rounded-[20px] p-2 shadow-bolso">
              {activeStats.items.length === 0 ? (
                <p className="px-4 py-10 text-center text-sm text-on-surface-variant">
                  Nenhuma compra registrada nesta fatura.
                </p>
              ) : (
                <ul className="divide-y divide-surface-container">
                  {activeStats.items.map((tx) => {
                    const cat = getCategory(tx.categoryId);
                    const subtitle = `${tx.installmentLabel ?? cat?.name ?? 'Compra'} · ${formatShortDate(tx.date)}`;
                    return (
                      <TransactionRow
                        key={tx.id}
                        transaction={tx}
                        category={cat}
                        subtitle={subtitle}
                        hideBalances={hideBalances}
                        onSelect={onSelectTransaction}
                        variant="card"
                      />
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        </div>
      )}

      <Modal
        open={payModalOpen && Boolean(activeCard && activeStats)}
        title="Pagar fatura"
        onClose={() => setPayModalOpen(false)}
      >
        {activeCard && activeStats && (
          <div className="flex flex-col gap-4">
            <div className="bg-surface-container-low rounded-2xl p-4 flex items-center justify-between">
              <span className="text-sm text-on-surface-variant">Valor total</span>
              <span className="font-headline text-xl font-bold text-on-surface tabular-nums">
                {formatBRL(activeStats.invoiceTotal)}
              </span>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface-variant">Debitar de</span>
              <select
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
            </label>

            <button
              type="button"
              disabled={!debitAccountId}
              onClick={() => {
                onPayInvoice(
                  activeCard.id,
                  debitAccountId,
                  activeStats.invoiceTotal,
                  resolveConcreteMonthKey(selectedMonth)
                );
                setPayModalOpen(false);
              }}
              className="w-full py-3.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              Confirmar pagamento
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
