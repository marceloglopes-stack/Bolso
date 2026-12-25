import { ReactNode } from 'react';
import { ArrowLeftRight, Check } from 'lucide-react';
import { CategoryIcon } from './Icons';
import { Modal } from './Modal';
import type { Category } from '../types/bolso';
import type { StatementPeriodFilter } from '../utils/finance';

export interface FilterChipOption {
  id: string;
  label: string;
  icon?: Category['icon'];
}

interface FilterRadioOption {
  id: string;
  label: string;
  leading?: ReactNode;
}

interface FilterRadioListProps {
  heading: string;
  ariaLabel: string;
  options: FilterRadioOption[];
  selectedId: string;
  onSelect: (id: string) => void;
}

function FilterRadioList({
  heading,
  ariaLabel,
  options,
  selectedId,
  onSelect,
}: FilterRadioListProps) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-xs font-semibold text-on-surface-variant px-1">{heading}</h3>
      <div
        role="radiogroup"
        aria-label={ariaLabel}
        className="flex flex-col rounded-2xl bg-surface-container-low p-1.5 gap-1"
      >
        {options.map((item) => {
          const selected = selectedId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onSelect(item.id)}
              className={`w-full px-3.5 py-2.5 min-h-[44px] rounded-xl flex items-center justify-between gap-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
                selected
                  ? 'bg-surface-variant text-primary font-semibold'
                  : 'text-on-surface hover:bg-surface-container'
              }`}
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                {item.leading}
                <span className="truncate">{item.label}</span>
              </span>
              {selected && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface StatementFilterModalProps {
  open: boolean;
  onClose: () => void;
  periodOptions: { id: StatementPeriodFilter; label: string }[];
  categoryOptions: FilterChipOption[];
  draftPeriod: StatementPeriodFilter;
  draftCategory: string;
  onChangeDraftPeriod: (period: StatementPeriodFilter) => void;
  onChangeDraftCategory: (catId: string) => void;
  onClearDraft: () => void;
  onApply: () => void;
}

export function StatementFilterModal({
  open,
  onClose,
  periodOptions,
  categoryOptions,
  draftPeriod,
  draftCategory,
  onChangeDraftPeriod,
  onChangeDraftCategory,
  onClearDraft,
  onApply,
}: StatementFilterModalProps) {
  const categoryRadioOptions: FilterRadioOption[] = categoryOptions.map((chip) => ({
    id: chip.id,
    label: chip.label,
    leading:
      chip.id === 'transferencia' ? (
        <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
      ) : chip.icon ? (
        <CategoryIcon name={chip.icon} className="w-4 h-4 shrink-0" />
      ) : undefined,
  }));

  return (
    <Modal open={open} title="Filtrar extrato" onClose={onClose}>
      <div className="flex flex-col gap-5">
        <FilterRadioList
          heading="Período"
          ariaLabel="Selecionar período"
          options={periodOptions}
          selectedId={draftPeriod}
          onSelect={(id) => onChangeDraftPeriod(id as StatementPeriodFilter)}
        />

        <FilterRadioList
          heading="Categoria"
          ariaLabel="Selecionar categoria"
          options={categoryRadioOptions}
          selectedId={draftCategory}
          onSelect={onChangeDraftCategory}
        />

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={onClearDraft}
            className="py-3 px-4 rounded-xl bg-surface-container-low text-on-surface text-sm font-semibold hover:bg-surface-container transition-colors cursor-pointer"
          >
            Limpar
          </button>
          <button
            type="button"
            onClick={onApply}
            className="py-3 px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer"
          >
            Aplicar filtros
          </button>
        </div>
      </div>
    </Modal>
  );
}
