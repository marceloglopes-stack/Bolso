import { Calendar } from 'lucide-react';
import { FIELD_INPUT_CLASS, FIELD_INPUT_COMPACT_CLASS } from './FormPrimitives';
import type { Account, CreditCard, TransactionType } from '../types/bolso';

export type TransactionDateMode = 'hoje' | 'ontem' | 'outro';

const DATE_MODE_OPTIONS: { id: TransactionDateMode; label: string }[] = [
  { id: 'hoje', label: 'Hoje' },
  { id: 'ontem', label: 'Ontem' },
  { id: 'outro', label: 'Outro dia' },
];

interface TransactionScheduleAndSourceProps {
  type: TransactionType;
  dateMode: TransactionDateMode;
  customDate: string;
  selectedSource: string;
  destinationAccountId: string;
  accounts: Account[];
  cards: CreditCard[];
  onChangeDateMode: (mode: TransactionDateMode) => void;
  onChangeCustomDate: (isoDate: string) => void;
  onChangeSource: (sourceKey: string) => void;
  onChangeDestinationAccount: (accountId: string) => void;
}

export function TransactionScheduleAndSource({
  type,
  dateMode,
  customDate,
  selectedSource,
  destinationAccountId,
  accounts,
  cards,
  onChangeDateMode,
  onChangeCustomDate,
  onChangeSource,
  onChangeDestinationAccount,
}: TransactionScheduleAndSourceProps) {
  return (
    <>
      {/* Date Selector */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Calendar className="w-[18px] h-[18px] text-on-surface-variant" aria-hidden="true" />
            <span className="text-xs font-semibold text-on-surface">Data</span>
          </div>
          <div className="flex items-center gap-1.5" role="group" aria-label="Escolher data">
            {DATE_MODE_OPTIONS.map((item) => {
              const active = dateMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeDateMode(item.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {dateMode === 'outro' && (
          <input
            type="date"
            value={customDate}
            onChange={(e) => onChangeCustomDate(e.target.value)}
            aria-label="Escolher data específica"
            className={FIELD_INPUT_COMPACT_CLASS}
          />
        )}
      </div>

      {/* Source Account / Card */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="tx-account" className="text-xs font-semibold text-on-surface">
          {type === 'transferencia' ? 'Conta de origem' : 'Conta ou cartão'}
        </label>
        <select
          id="tx-account"
          value={selectedSource}
          onChange={(e) => onChangeSource(e.target.value)}
          className={FIELD_INPUT_CLASS}
        >
          {accounts.map((acc) => (
            <option key={acc.id} value={`account:${acc.id}`}>
              {acc.name} ({acc.type})
            </option>
          ))}
          {type === 'despesa' &&
            cards.map((card) => (
              <option key={card.id} value={`card:${card.id}`}>
                Cartão {card.name} · •• {card.last4}
              </option>
            ))}
        </select>
      </div>

      {/* Destination Account for Transfers */}
      {type === 'transferencia' && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="tx-dest-account" className="text-xs font-semibold text-on-surface">
            Conta de destino
          </label>
          <select
            id="tx-dest-account"
            value={destinationAccountId}
            onChange={(e) => onChangeDestinationAccount(e.target.value)}
            className={FIELD_INPUT_CLASS}
          >
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name} ({acc.type})
              </option>
            ))}
          </select>
        </div>
      )}
    </>
  );
}
