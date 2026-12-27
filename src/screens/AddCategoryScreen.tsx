import { FormEvent, useState } from 'react';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { FIELD_INPUT_CLASS, FormFooter } from '../components/FormPrimitives';
import { CategoryIcon, PICKABLE_CATEGORY_ICONS } from '../components/Icons';
import { Switch } from '../components/Modal';
import type { Category, CategoryIconKey, ColorToken } from '../types/bolso';
import { getColorTokenClasses } from '../utils/format';

interface AddCategoryScreenProps {
  editingCategory?: Category | null;
  canDelete?: boolean;
  onSave: (cat: Omit<Category, 'id'>, existingId?: string) => void;
  onDelete?: (categoryId: string) => void;
}

const COLOR_OPTIONS: { token: ColorToken; label: string; bgClass: string }[] = [
  { token: 'primary', label: 'Verde Bolso', bgClass: 'bg-primary' },
  { token: 'primary-container', label: 'Verde Folha', bgClass: 'bg-primary-container' },
  { token: 'secondary', label: 'Âmbar', bgClass: 'bg-secondary' },
  { token: 'secondary-container', label: 'Laranja Suave', bgClass: 'bg-secondary-container' },
  { token: 'tertiary', label: 'Borgonha', bgClass: 'bg-tertiary' },
  { token: 'inverse', label: 'Grafite', bgClass: 'bg-inverse-surface' },
];

export function AddCategoryScreen({
  editingCategory = null,
  canDelete = false,
  onSave,
  onDelete,
}: AddCategoryScreenProps) {
  const [name, setName] = useState(editingCategory?.name ?? 'Pets');
  const [type, setType] = useState<'despesa' | 'receita'>(editingCategory?.type ?? 'despesa');
  const [icon, setIcon] = useState<CategoryIconKey>(editingCategory?.icon ?? 'pets');
  const [colorToken, setColorToken] = useState<ColorToken>(
    editingCategory?.colorToken ?? 'primary'
  );
  const [showInCharts, setShowInCharts] = useState(editingCategory?.showInCharts ?? true);

  const isDefaultCategory = Boolean(editingCategory?.isDefault);
  const previewColors = getColorTokenClasses(colorToken);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave(
      {
        name: name.trim() || 'Nova categoria',
        type: isDefaultCategory && editingCategory ? editingCategory.type : type,
        icon,
        colorToken,
        showInCharts,
        isDefault: editingCategory?.isDefault,
      },
      editingCategory?.id
    );
  };

  return (
    <form onSubmit={handleSubmit} className="px-5 lg:px-8 pb-32 flex flex-col gap-6">
      {/* Live Preview Card */}
      <section
        aria-label="Pré-visualização da categoria"
        className="bg-surface-container-lowest rounded-[20px] p-5 shadow-bolso flex items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className={`w-12 h-12 rounded-2xl inline-flex items-center justify-center shrink-0 transition-colors ${previewColors.bgSolid} ${previewColors.fgSolid}`}
          >
            <CategoryIcon name={icon} className="w-6 h-6" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs text-on-surface-variant">Pré-visualização</span>
            <span className="text-base font-semibold text-on-surface truncate">
              {name.trim() || 'Nova categoria'}
            </span>
          </div>
        </div>

        <span className="text-xs font-semibold text-on-surface-variant shrink-0">
          {type === 'despesa' ? 'Despesa' : 'Receita'}
        </span>
      </section>

      {/* Form Details */}
      <section
        aria-label="Detalhes da categoria"
        className="bg-surface-container-lowest rounded-[20px] p-5 lg:p-6 shadow-bolso flex flex-col gap-5"
      >
        {/* Type */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-on-surface">Tipo de lançamento</span>
          <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Selecionar tipo da categoria">
            <button
              type="button"
              disabled={isDefaultCategory}
              aria-pressed={type === 'despesa'}
              onClick={() => setType('despesa')}
              className={`flex items-center justify-center gap-1.5 px-3 py-3 rounded-2xl text-xs font-semibold transition-colors ${
                type === 'despesa'
                  ? 'bg-surface-variant text-primary ring-2 ring-primary'
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
              } ${isDefaultCategory ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <ArrowDown className="w-4 h-4" aria-hidden="true" />
              <span>Despesa</span>
            </button>
            <button
              type="button"
              disabled={isDefaultCategory}
              aria-pressed={type === 'receita'}
              onClick={() => setType('receita')}
              className={`flex items-center justify-center gap-1.5 px-3 py-3 rounded-2xl text-xs font-semibold transition-colors ${
                type === 'receita'
                  ? 'bg-surface-variant text-primary ring-2 ring-primary'
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
              } ${isDefaultCategory ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <ArrowUp className="w-4 h-4" aria-hidden="true" />
              <span>Receita</span>
            </button>
          </div>
          {isDefaultCategory && (
            <span className="text-xs text-on-surface-variant">
              O tipo das categorias padrão não pode ser alterado.
            </span>
          )}
        </div>

        {/* Name */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="category-name" className="text-xs font-semibold text-on-surface">
            Nome da categoria
          </label>
          <input
            id="category-name"
            type="text"
            maxLength={28}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Pets, Educação, Lazer..."
            className={FIELD_INPUT_CLASS}
          />
        </div>

        {/* Icons */}
        <div className="flex flex-col gap-2.5">
          <span className="text-xs font-semibold text-on-surface">Ícone</span>
          <div className="grid grid-cols-5 gap-2.5" role="group" aria-label="Escolher ícone da categoria">
            {PICKABLE_CATEGORY_ICONS.map((item) => {
              const active = icon === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={active}
                  aria-label={`Ícone de ${item.label}`}
                  onClick={() => setIcon(item.key)}
                  className={`h-12 rounded-2xl flex items-center justify-center transition-colors cursor-pointer ${
                    active
                      ? 'bg-surface-variant text-primary ring-2 ring-primary'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  <CategoryIcon name={item.key} className="w-5 h-5" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Colors */}
        <div className="flex flex-col gap-2.5">
          <span className="text-xs font-semibold text-on-surface">Cor de destaque</span>
          <div className="flex items-center justify-between gap-2" role="group" aria-label="Escolher cor da categoria">
            {COLOR_OPTIONS.map((opt) => {
              const active = colorToken === opt.token;
              return (
                <button
                  key={opt.token}
                  type="button"
                  aria-pressed={active}
                  aria-label={opt.label}
                  onClick={() => setColorToken(opt.token)}
                  className={`w-10 h-10 rounded-full transition-transform cursor-pointer ${opt.bgClass} ${
                    active ? 'ring-2 ring-offset-2 ring-offset-surface-container-lowest ring-primary scale-105' : ''
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Show in charts */}
        <div className="flex items-center justify-between gap-4 pt-1">
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-on-surface">Exibir nos gráficos</span>
            <span className="text-xs text-on-surface-variant">
              Incluir esta categoria no resumo do painel
            </span>
          </div>
          <Switch
            checked={showInCharts}
            onChange={setShowInCharts}
            label="Exibir nos gráficos"
          />
        </div>

        {editingCategory && canDelete && onDelete && (
          <button
            type="button"
            onClick={() => onDelete(editingCategory.id)}
            className="mt-1 inline-flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-error hover:underline cursor-pointer"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Excluir esta categoria</span>
          </button>
        )}
      </section>

      <FormFooter label={editingCategory ? 'Salvar alterações' : 'Salvar categoria'} />
    </form>
  );
}
