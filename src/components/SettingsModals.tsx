import { useState } from 'react';
import { CreditCard as CreditCardIcon, Pencil, Plus, Trash2 } from 'lucide-react';
import { FIELD_INPUT_CLASS, FIELD_INPUT_NUM_CLASS } from './FormPrimitives';
import { CategoryIcon } from './Icons';
import { Modal } from './Modal';
import type { Account, Category, CreditCard, ScreenId, UserProfile } from '../types/bolso';
import {
  formatBRL,
  formatBRLInput,
  getColorTokenClasses,
  getInitials,
  parseBRLInput,
} from '../utils/format';

interface EditProfileModalProps {
  open: boolean;
  user: UserProfile;
  onClose: () => void;
  onSave: (patch: Partial<UserProfile>) => void;
}

export function EditProfileModal({ open, user, onClose, onSave }: EditProfileModalProps) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [limitRaw, setLimitRaw] = useState(formatBRLInput(user.monthlyGlobalLimit));

  const handleSave = () => {
    const trimmedName = name.trim() || user.name;
    const trimmedEmail = email.trim() || user.email;
    const parsedLimit = parseBRLInput(limitRaw);
    onSave({
      name: trimmedName,
      email: trimmedEmail,
      initials: getInitials(trimmedName),
      monthlyGlobalLimit: parsedLimit > 0 ? parsedLimit : user.monthlyGlobalLimit,
    });
    onClose();
  };

  return (
    <Modal open={open} title="Editar perfil" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-on-surface">Nome</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={FIELD_INPUT_CLASS}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-on-surface">E-mail</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={FIELD_INPUT_CLASS}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-on-surface">Limite mensal geral (R$)</span>
          <input
            type="text"
            inputMode="decimal"
            value={limitRaw}
            onChange={(e) => setLimitRaw(e.target.value)}
            className={FIELD_INPUT_NUM_CLASS}
          />
        </label>
        <button
          type="button"
          onClick={handleSave}
          className="w-full py-3.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer"
        >
          Salvar alterações
        </button>
      </div>
    </Modal>
  );
}

interface ClosingDayModalProps {
  open: boolean;
  closingDay: number;
  onClose: () => void;
  onSelect: (day: number) => void;
}

export function ClosingDayModal({
  open,
  closingDay,
  onClose,
  onSelect,
}: ClosingDayModalProps) {
  return (
    <Modal open={open} title="Fechamento do mês" onClose={onClose}>
      <div className="grid grid-cols-4 gap-2">
        {[1, 5, 10, 15, 20, 25, 28].map((day) => {
          const active = closingDay === day;
          return (
            <button
              key={day}
              type="button"
              onClick={() => {
                onSelect(day);
                onClose();
              }}
              className={`py-3 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
              }`}
            >
              Dia {day}
            </button>
          );
        })}
      </div>
    </Modal>
  );
}

interface AccountsManagerModalProps {
  open: boolean;
  accounts: Account[];
  cards: CreditCard[];
  getAccountBalance: (accountId: string) => number;
  onClose: () => void;
  onEditAccount: (account: Account) => void;
  onDeleteAccount: (accountId: string) => void;
  onEditCard: (card: CreditCard) => void;
  onDeleteCard: (cardId: string) => void;
  onNavigate: (screen: ScreenId) => void;
}

interface ManagerSectionHeaderProps {
  title: string;
  actionLabel: string;
  onAction: () => void;
}

function ManagerSectionHeader({ title, actionLabel, onAction }: ManagerSectionHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs font-semibold text-on-surface-variant">{title}</span>
      <button
        type="button"
        onClick={onAction}
        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{actionLabel}</span>
      </button>
    </div>
  );
}

export function AccountsManagerModal({
  open,
  accounts,
  cards,
  getAccountBalance,
  onClose,
  onEditAccount,
  onDeleteAccount,
  onEditCard,
  onDeleteCard,
  onNavigate,
}: AccountsManagerModalProps) {
  return (
    <Modal open={open} title="Contas e cartões" onClose={onClose}>
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <ManagerSectionHeader
            title="Contas e carteiras"
            actionLabel="Nova conta"
            onAction={() => {
              onClose();
              onNavigate('add-account');
            }}
          />
          <ul className="divide-y divide-surface-container bg-surface-container-low rounded-2xl p-1.5">
            {accounts.map((acc) => (
              <li key={acc.id} className="px-3 py-2.5 flex items-center justify-between gap-2">
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-semibold text-on-surface truncate">{acc.name}</span>
                  <span className="text-xs text-on-surface-variant tabular-nums">
                    {acc.institution} · {formatBRL(getAccountBalance(acc.id))}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onEditAccount(acc);
                    }}
                    aria-label={`Editar ${acc.name}`}
                    className="w-8 h-8 rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-variant inline-flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  {accounts.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteAccount(acc.id)}
                      aria-label={`Excluir ${acc.name}`}
                      className="w-8 h-8 rounded-full text-on-surface-variant hover:text-error hover:bg-error-container/30 inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-2">
          <ManagerSectionHeader
            title="Cartões de crédito"
            actionLabel="Novo cartão"
            onAction={() => {
              onClose();
              onNavigate('add-card');
            }}
          />
          <ul className="divide-y divide-surface-container bg-surface-container-low rounded-2xl p-1.5">
            {cards.map((card) => (
              <li key={card.id} className="px-3 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <CreditCardIcon className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-semibold text-on-surface truncate">
                      {card.name} · •• {card.last4}
                    </span>
                    <span className="text-xs text-on-surface-variant tabular-nums">
                      {card.brand} · Limite {formatBRL(card.limit)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onEditCard(card);
                    }}
                    aria-label={`Editar ${card.name}`}
                    className="w-8 h-8 rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-variant inline-flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  {cards.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteCard(card.id)}
                      aria-label={`Excluir ${card.name}`}
                      className="w-8 h-8 rounded-full text-on-surface-variant hover:text-error hover:bg-error-container/30 inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Modal>
  );
}

interface CategoriesManagerModalProps {
  open: boolean;
  categories: Category[];
  onClose: () => void;
  onEditCategory: (category: Category) => void;
  onDeleteCategory: (categoryId: string) => void;
  onNavigate: (screen: ScreenId) => void;
}

export function CategoriesManagerModal({
  open,
  categories,
  onClose,
  onEditCategory,
  onDeleteCategory,
  onNavigate,
}: CategoriesManagerModalProps) {
  return (
    <Modal open={open} title="Categorias" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate('add-category');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Nova categoria</span>
          </button>
        </div>
        <ul className="divide-y divide-surface-container bg-surface-container-low rounded-2xl p-1.5">
          {categories.map((cat) => {
            const colors = getColorTokenClasses(cat.colorToken);
            return (
              <li key={cat.id} className="px-3 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 ${colors.bgSolid} ${colors.fgSolid}`}
                  >
                    <CategoryIcon name={cat.icon} className="w-4 h-4" />
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-semibold text-on-surface truncate">{cat.name}</span>
                    <span className="text-xs text-on-surface-variant">
                      {cat.type === 'receita' ? 'Receita' : 'Despesa'}
                      {cat.showInCharts ? ' · Nos gráficos' : ''}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onEditCategory(cat);
                    }}
                    aria-label={`Editar categoria ${cat.name}`}
                    className="w-8 h-8 rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-variant inline-flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  {!cat.isDefault && (
                    <button
                      type="button"
                      onClick={() => onDeleteCategory(cat.id)}
                      aria-label={`Excluir categoria ${cat.name}`}
                      className="w-8 h-8 rounded-full text-on-surface-variant hover:text-error hover:bg-error-container/30 inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </Modal>
  );
}

interface ConfirmClearDataModalProps {
  open: boolean;
  transactionCount: number;
  onClose: () => void;
  onConfirm: () => void;
}

export function ConfirmClearDataModal({
  open,
  transactionCount,
  onClose,
  onConfirm,
}: ConfirmClearDataModalProps) {
  return (
    <Modal open={open} title="Limpar lançamentos?" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-on-surface-variant leading-relaxed">
          {transactionCount > 0
            ? `Isso vai remover ${transactionCount === 1 ? '1 lançamento' : `os ${transactionCount} lançamentos`} e zerar os saldos iniciais das contas, faturas anteriores dos cartões e valores acumulados das metas.`
            : 'Isso vai zerar os saldos iniciais das contas, faturas anteriores dos cartões e valores acumulados das metas.'}{' '}
          Suas contas, cartões, categorias, limites, PIN e preferências continuam configurados para você começar a usar o Bolso imediatamente.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onClose}
            className="py-3 rounded-xl bg-surface-container-low text-on-surface text-sm font-semibold hover:bg-surface-container cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="py-3 rounded-xl bg-error text-on-error text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            Limpar e zerar
          </button>
        </div>
      </div>
    </Modal>
  );
}

interface ConfirmResetModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function ConfirmResetModal({ open, onClose, onConfirm }: ConfirmResetModalProps) {
  return (
    <Modal open={open} title="Restaurar base de exemplo?" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-on-surface-variant leading-relaxed">
          Isso vai substituir seus dados atuais pelos lançamentos, contas, cartões e preferências de exemplo iniciais.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onClose}
            className="py-3 rounded-xl bg-surface-container-low text-on-surface text-sm font-semibold hover:bg-surface-container cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="py-3 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer"
          >
            Restaurar
          </button>
        </div>
      </div>
    </Modal>
  );
}

