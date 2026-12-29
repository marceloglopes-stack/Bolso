import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { ScreenHeader } from '../components/ScreenHeader';
import {
  type FilterChipOption,
  StatementFilterModal,
} from '../components/StatementFilterModal';
import { TransactionRow } from '../components/TransactionRow';
import type { Category, MonthOption, Transaction } from '../types/bolso';
import {
  computeMonthlyTotals,
  filterStatementTransactions,
  getStatementReferenceDate,
  groupTransactionsByDate,
  resolveValidCategoryFilter,
  type StatementPeriodFilter,
} from '../utils/finance';
import { exportTransactionsCSV } from '../utils/exportCsv';
import {
  buildMonthOption,
  formatBRL,
  formatDayHeading,
  getPreviousMonthKey,
  isAllMonths,
  maskValue,
} from '../utils/format';

interface StatementScreenProps {
  selectedMonth: string;
  availableMonths: MonthOption[];
  onSelectMonth: (monthKey: string) => void;
  hideBalances: boolean;
  onToggleHideBalances: () => void;
  transactions: Transaction[];
  categories: Category[];
  initialCategoryFilter: string;
  onChangeCategoryFilter: (catId: string) => void;
  onSelectTransaction: (tx: Transaction) => void;
  onOpenSettings: () => void;
}

export function StatementScreen({
  selectedMonth,
  availableMonths,
  onSelectMonth,
  hideBalances,
  onToggleHideBalances,
  transactions,
  categories,
  initialCategoryFilter,
  onChangeCategoryFilter,
  onSelectTransaction,
  onOpenSettings,
}: StatementScreenProps) {
  const [periodFilter, setPeriodFilter] = useState<StatementPeriodFilter>('mes');
  const [query, setQuery] = useState('');
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [draftPeriod, setDraftPeriod] = useState<StatementPeriodFilter>('mes');
  const [draftCategory, setDraftCategory] = useState<string>('todas');

  const isAll = isAllMonths(selectedMonth);
  const monthObj =
    availableMonths.find((m) => m.key === selectedMonth) ?? buildMonthOption(selectedMonth);
  const prevMonthKey = getPreviousMonthKey(selectedMonth);
  const prevMonthObj =
    availableMonths.find((m) => m.key === prevMonthKey) ?? buildMonthOption(prevMonthKey);

  const validCategoryFilter = useMemo(
    () => resolveValidCategoryFilter(initialCategoryFilter, categories),
    [initialCategoryFilter, categories]
  );

  const referenceAnchorDate = useMemo(
    () => getStatementReferenceDate(transactions),
    [transactions]
  );

  const filtered = useMemo(
    () =>
      filterStatementTransactions({
        transactions,
        categories,
        periodFilter,
        selectedMonth,
        prevMonthKey,
        categoryFilter: validCategoryFilter,
        query,
        referenceAnchorDate,
      }),
    [
      transactions,
      categories,
      periodFilter,
      selectedMonth,
      prevMonthKey,
      validCategoryFilter,
      query,
      referenceAnchorDate,
    ]
  );

  const { income: totalIn, expenses: totalOut } = useMemo(
    () => computeMonthlyTotals(filtered),
    [filtered]
  );

  const grouped = useMemo(() => groupTransactionsByDate(filtered), [filtered]);

  const getCategory = (id: string) => categories.find((c) => c.id === id);

  const filterOptions = useMemo<FilterChipOption[]>(() => {
    const base: FilterChipOption[] = [{ id: 'todas', label: 'Todas' }];
    for (const cat of categories) {
      if (cat.id === 'outros') continue;
      base.push({
        id: cat.id,
        label: cat.id === 'receita' ? 'Receitas' : cat.name,
        icon: cat.icon,
      });
    }
    if (categories.some((c) => c.id === 'outros')) {
      base.push({ id: 'outros', label: 'Outros', icon: 'category' });
    }
    base.push({ id: 'transferencia', label: 'Transferências' });
    if (validCategoryFilter === 'saude-lazer') {
      base.splice(1, 0, { id: 'saude-lazer', label: 'Saúde e Lazer', icon: 'fitness_center' });
    }
    return base;
  }, [categories, validCategoryFilter]);

  const periodOptions: { id: StatementPeriodFilter; label: string }[] = isAll
    ? [
        { id: 'mes', label: 'Todos os meses' },
        { id: '7d', label: '7 dias' },
        { id: '90d', label: '90 dias' },
      ]
    : [
        { id: '7d', label: '7 dias' },
        { id: 'mes', label: monthObj.label },
        { id: 'anterior', label: prevMonthObj ? prevMonthObj.label : 'Mês passado' },
        { id: '90d', label: '90 dias' },
        { id: 'todos', label: 'Todos os meses' },
      ];

  const activeFilterCount =
    (periodFilter !== 'mes' ? 1 : 0) + (validCategoryFilter !== 'todas' ? 1 : 0);
  const hasFilters = activeFilterCount > 0 || query.trim() !== '';

  const activePeriodLabel =
    periodOptions.find((p) => p.id === periodFilter)?.label ??
    (isAll ? 'Todos os meses' : monthObj.label);
  const activeCategoryLabel =
    filterOptions.find((c) => c.id === validCategoryFilter)?.label ?? 'Todas';

  const openFilterModal = () => {
    setDraftPeriod(periodFilter);
    setDraftCategory(validCategoryFilter);
    setFilterModalOpen(true);
  };

  const applyFilters = () => {
    setPeriodFilter(draftPeriod);
    onChangeCategoryFilter(draftCategory);
    setFilterModalOpen(false);
  };

  const resetFilters = () => {
    onChangeCategoryFilter('todas');
    setPeriodFilter('mes');
    setQuery('');
  };

  const handleExport = () =>
    exportTransactionsCSV(filtered, (id) => getCategory(id)?.name ?? 'Outros');

  return (
    <div className="px-5 lg:px-8 pt-6 pb-28 lg:pb-12 flex flex-col gap-5">
      <ScreenHeader
        eyebrow="Movimentações"
        title="Extrato"
        selectedMonth={selectedMonth}
        availableMonths={availableMonths}
        onSelectMonth={(m) => {
          onSelectMonth(m);
          setPeriodFilter('mes');
        }}
        hideBalances={hideBalances}
        onToggleHideBalances={onToggleHideBalances}
        onOpenSettings={onOpenSettings}
      />

      {/* Period Summary Card */}
      <section
        aria-label="Resumo do período"
        className="bg-surface-container-lowest rounded-[20px] p-4 lg:p-5 shadow-bolso grid grid-cols-2 lg:grid-cols-3 gap-4 items-center"
      >
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <ArrowDown className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <span className="text-xs font-medium text-on-surface-variant">Entradas no período</span>
          </div>
          <span className="text-base lg:text-xl font-semibold text-primary tabular-nums truncate">
            {maskValue(formatBRL(totalIn, { showSign: totalIn > 0 }), hideBalances, true)}
          </span>
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <ArrowUp className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
            <span className="text-xs font-medium text-on-surface-variant">Saídas no período</span>
          </div>
          <span className="text-base lg:text-xl font-semibold text-on-surface tabular-nums truncate">
            {maskValue(formatBRL(totalOut, { forceMinus: totalOut > 0 }), hideBalances, true)}
          </span>
        </div>

        <div className="hidden lg:flex justify-end">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-xs font-semibold hover:bg-surface-container disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>Exportar CSV</span>
          </button>
        </div>
      </section>

      {/* Search & Filter Trigger */}
      <section aria-label="Filtros de extrato" className="flex flex-col gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar lançamento..."
              aria-label="Buscar lançamento"
              className="w-full min-h-[44px] rounded-full border border-outline-variant/60 bg-surface-container-lowest pl-10 pr-9 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpar busca"
                className="w-7 h-7 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:text-on-surface absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={openFilterModal}
            aria-haspopup="dialog"
            aria-expanded={filterModalOpen}
            className={`shrink-0 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
              activeFilterCount > 0
                ? 'bg-primary text-on-primary shadow-bolso-soft hover:bg-primary-container'
                : 'bg-surface-container-lowest text-on-surface shadow-bolso-soft border border-outline-variant/50 hover:bg-surface-container-low'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Filtros</span>
            {activeFilterCount > 0 && <span className="tabular-nums">({activeFilterCount})</span>}
          </button>
        </div>

        {activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {periodFilter !== 'mes' && (
              <div className="inline-flex items-center rounded-full bg-surface-variant text-primary text-xs font-semibold">
                <button
                  type="button"
                  onClick={openFilterModal}
                  className="pl-3.5 pr-1.5 py-1.5 hover:underline cursor-pointer whitespace-nowrap"
                >
                  Período: {activePeriodLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setPeriodFilter('mes')}
                  aria-label="Remover filtro de período"
                  className="pr-2.5 pl-1 py-1.5 rounded-r-full hover:text-on-surface cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {validCategoryFilter !== 'todas' && (
              <div className="inline-flex items-center rounded-full bg-surface-variant text-primary text-xs font-semibold">
                <button
                  type="button"
                  onClick={openFilterModal}
                  className="pl-3.5 pr-1.5 py-1.5 hover:underline cursor-pointer whitespace-nowrap"
                >
                  Categoria: {activeCategoryLabel}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeCategoryFilter('todas')}
                  aria-label="Remover filtro de categoria"
                  className="pr-2.5 pl-1 py-1.5 rounded-r-full hover:text-on-surface cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Count & Reset Row */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <span className="text-xs font-semibold text-on-surface-variant tabular-nums">
          {filtered.length === 1
            ? '1 lançamento encontrado'
            : `${filtered.length} lançamentos encontrados`}
        </span>

        <div className="flex items-center gap-4">
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              Limpar filtros
            </button>
          )}
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handleExport}
            className="lg:hidden inline-flex items-center gap-1 text-xs font-semibold text-on-surface-variant hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Grouped Transaction List */}
      {grouped.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-[20px] p-10 text-center shadow-bolso flex flex-col items-center gap-3">
          <p className="text-sm font-semibold text-on-surface">Nenhum lançamento encontrado</p>
          <p className="text-xs text-on-surface-variant">
            Tente mudar o período, categoria ou termo de busca.
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-1 px-4 py-2 rounded-full bg-surface-variant text-primary text-xs font-semibold hover:bg-surface-container transition-colors cursor-pointer"
            >
              Limpar filtros
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {grouped.map(([dateKey, items]) => (
            <section key={dateKey} className="flex flex-col gap-2">
              <h2 className="text-xs font-semibold text-on-surface-variant px-1">
                {formatDayHeading(dateKey)}
              </h2>
              <ul className="bg-surface-container-lowest rounded-[20px] p-2 shadow-bolso divide-y divide-surface-container">
                {items.map((tx) => {
                  const cat = getCategory(tx.categoryId);
                  const subtitle = `${tx.type === 'transferencia' ? 'Transferência' : cat?.name ?? 'Outros'} · ${tx.time} · ${tx.paymentMethodLabel}${tx.installmentLabel ? ` · ${tx.installmentLabel}` : ''}`;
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
            </section>
          ))}
        </div>
      )}

      <StatementFilterModal
        open={filterModalOpen}
        onClose={() => setFilterModalOpen(false)}
        periodOptions={periodOptions}
        categoryOptions={filterOptions}
        draftPeriod={draftPeriod}
        draftCategory={draftCategory}
        onChangeDraftPeriod={setDraftPeriod}
        onChangeDraftCategory={setDraftCategory}
        onClearDraft={() => {
          setDraftPeriod('mes');
          setDraftCategory('todas');
        }}
        onApply={applyFilters}
      />
    </div>
  );
}
