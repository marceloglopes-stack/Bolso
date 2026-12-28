import { ArrowLeftRight } from 'lucide-react';
import { CategoryIcon } from './Icons';
import type { Category, Transaction } from '../types/bolso';
import { daysUntilDate } from '../utils/dueAlerts';
import { formatBRL, maskValue } from '../utils/format';

interface TransactionRowProps {
  transaction: Transaction;
  category?: Category;
  subtitle: string;
  hideBalances: boolean;
  onSelect: (tx: Transaction) => void;
  variant?: 'default' | 'card';
}

export function TransactionRow({
  transaction: tx,
  category,
  subtitle,
  hideBalances,
  onSelect,
  variant = 'default',
}: TransactionRowProps) {
  const isIncome = tx.type === 'receita';
  const isTransfer = tx.type === 'transferencia';
  const iconKey = tx.iconOverride ?? category?.icon ?? 'category';

  const iconWrapClass =
    variant === 'card'
      ? 'bg-surface-container-low text-on-surface-variant'
      : isIncome
      ? 'bg-surface-variant text-primary'
      : tx.categoryId === 'alimentacao'
      ? 'bg-surface-container-low text-secondary'
      : 'bg-surface-container-low text-on-surface-variant';

  const formattedAmount =
    variant === 'card'
      ? formatBRL(tx.amount)
      : isIncome
      ? formatBRL(tx.amount, { showSign: true })
      : isTransfer
      ? formatBRL(tx.amount)
      : formatBRL(tx.amount, { forceMinus: true });

  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(tx)}
        className="w-full px-3 py-3 flex items-center justify-between gap-3 rounded-xl hover:bg-surface-container-low transition-colors text-left min-h-[56px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`w-10 h-10 rounded-xl inline-flex items-center justify-center shrink-0 ${iconWrapClass}`}
          >
            {isTransfer ? (
              <ArrowLeftRight className="w-[18px] h-[18px]" aria-hidden="true" />
            ) : (
              <CategoryIcon name={iconKey} className="w-5 h-5" />
            )}
          </span>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-semibold text-on-surface truncate">
              {tx.description}
            </span>
            <span className="text-xs text-on-surface-variant truncate">
              {subtitle}
              {tx.type === 'despesa' && !tx.isInvoicePayment && tx.dueDate && tx.isPaid === false && (
                <span
                  className={`ml-1.5 font-semibold ${
                    daysUntilDate(tx.dueDate) < 0 ? 'text-error' : 'text-secondary'
                  }`}
                >
                  · {daysUntilDate(tx.dueDate) < 0 ? 'Em atraso' : 'Pendente'}
                </span>
              )}
            </span>
          </div>
        </div>

        <span
          className={`text-sm font-semibold tabular-nums shrink-0 whitespace-nowrap ${
            variant === 'default' && isIncome ? 'text-primary' : 'text-on-surface'
          }`}
        >
          {maskValue(formattedAmount, hideBalances, true)}
        </span>
      </button>
    </li>
  );
}
