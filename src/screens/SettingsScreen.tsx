import { useState } from 'react';
import {
  Bell,
  Calendar,
  ChevronRight,
  EyeOff,
  Landmark,
  Lock,
  LogOut,
  Moon,
  RotateCcw,
  Shapes,
  Smartphone,
} from 'lucide-react';
import { Switch } from '../components/Modal';
import { PinActionModal, type PinModalMode } from '../components/PinModals';
import { PWAInstallSettingsRow } from '../components/PWAInstallControl';
import {
  AccountsManagerModal,
  CategoriesManagerModal,
  ClosingDayModal,
  ConfirmResetModal,
  EditProfileModal,
} from '../components/SettingsModals';
import type { Account, Category, CreditCard, ScreenId, UserProfile } from '../types/bolso';
import { hasPinConfigured } from '../utils/pin';

interface SettingsScreenProps {
  user: UserProfile;
  accounts: Account[];
  cards: CreditCard[];
  categories: Category[];
  getAccountBalance: (accountId: string) => number;
  onUpdateUser: (patch: Partial<UserProfile>) => void;
  onEditAccount: (account: Account) => void;
  onDeleteAccount: (accountId: string) => void;
  onEditCard: (card: CreditCard) => void;
  onDeleteCard: (cardId: string) => void;
  onEditCategory: (category: Category) => void;
  onDeleteCategory: (categoryId: string) => void;
  onNavigate: (screen: ScreenId) => void;
  onSignOut: () => void;
  onResetAllData: () => void;
}

export function SettingsScreen({
  user,
  accounts,
  cards,
  categories,
  getAccountBalance,
  onUpdateUser,
  onEditAccount,
  onDeleteAccount,
  onEditCard,
  onDeleteCard,
  onEditCategory,
  onDeleteCategory,
  onNavigate,
  onSignOut,
  onResetAllData,
}: SettingsScreenProps) {
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [closingModalOpen, setClosingModalOpen] = useState(false);
  const [accountsModalOpen, setAccountsModalOpen] = useState(false);
  const [categoriesModalOpen, setCategoriesModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [pinModalMode, setPinModalMode] = useState<PinModalMode>(null);

  const pinConfigured = hasPinConfigured(user);
  const customCategoriesCount = categories.filter((c) => !c.isDefault).length;

  return (
    <main className="px-5 lg:px-8 pb-14 flex flex-col gap-6">
      {/* User Identity Card */}
      <section
        aria-label="Perfil do usuário"
        className="bg-surface-container-lowest rounded-[20px] p-5 shadow-bolso flex items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-full bg-primary text-on-primary inline-flex items-center justify-center shrink-0 font-headline text-base font-bold">
            {user.initials}
          </div>
          <div className="flex flex-col min-w-0">
            <h2 className="text-base font-semibold text-on-surface truncate">{user.name}</h2>
            <span className="text-xs text-on-surface-variant truncate">{user.email}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setEditProfileOpen(true)}
          className="px-3.5 py-2 rounded-xl bg-surface-container-low text-on-surface text-xs font-semibold hover:bg-surface-container transition-colors shrink-0 cursor-pointer"
        >
          Editar
        </button>
      </section>

      {/* Preferências */}
      <section aria-label="Preferências do aplicativo" className="flex flex-col gap-2.5">
        <h2 className="text-xs font-semibold text-on-surface-variant px-1">Preferências</h2>

        <ul className="bg-surface-container-lowest rounded-[20px] p-2 shadow-bolso divide-y divide-surface-container">
          <li>
            <button
              type="button"
              onClick={() => setClosingModalOpen(true)}
              className="w-full px-3 py-3 flex items-center justify-between gap-3 rounded-xl hover:bg-surface-container-low transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-surface-container-low text-primary inline-flex items-center justify-center shrink-0">
                  <Calendar className="w-[18px] h-[18px]" aria-hidden="true" />
                </span>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-on-surface">Fechamento do mês</span>
                  <span className="text-xs text-on-surface-variant">
                    {user.closingDay === 1 ? 'Todo dia 1º' : `Todo dia ${user.closingDay}`}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-[18px] h-[18px] text-on-surface-variant shrink-0" aria-hidden="true" />
            </button>
          </li>

          <li className="px-3 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-surface-container-low text-on-surface-variant inline-flex items-center justify-center shrink-0">
                <EyeOff className="w-[18px] h-[18px]" aria-hidden="true" />
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-on-surface">Ocultar saldos ao abrir</span>
                <span className="text-xs text-on-surface-variant">Modo privacidade inicial</span>
              </div>
            </div>
            <Switch
              checked={user.hideBalancesOnOpen}
              onChange={(next) => onUpdateUser({ hideBalancesOnOpen: next })}
              label="Ocultar saldos ao abrir"
            />
          </li>

          <li className="px-3 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-surface-variant text-primary inline-flex items-center justify-center shrink-0">
                <Bell className="w-[18px] h-[18px]" aria-hidden="true" />
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-on-surface">Lembretes de vencimento</span>
                <span className="text-xs text-on-surface-variant">Avisar 2 dias antes</span>
              </div>
            </div>
            <Switch
              checked={user.dueReminders}
              onChange={(next) => onUpdateUser({ dueReminders: next })}
              label="Lembretes de vencimento"
            />
          </li>

          <li className="px-3 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-surface-container-low text-on-surface-variant inline-flex items-center justify-center shrink-0">
                <Moon className="w-[18px] h-[18px]" aria-hidden="true" />
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-on-surface">Tema escuro</span>
                <span className="text-xs text-on-surface-variant">
                  {user.darkMode ? 'Ativado' : 'Usando tema claro'}
                </span>
              </div>
            </div>
            <Switch
              checked={user.darkMode}
              onChange={(next) => onUpdateUser({ darkMode: next })}
              label="Tema escuro"
            />
          </li>

          <li className="px-3 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-surface-container-low text-primary inline-flex items-center justify-center shrink-0">
                <Smartphone className="w-[18px] h-[18px]" aria-hidden="true" />
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-on-surface">Dados locais offline</span>
                <span className="text-xs text-primary">Salvos neste navegador</span>
              </div>
            </div>
          </li>

          <PWAInstallSettingsRow />
        </ul>
      </section>

      {/* Contas e Segurança */}
      <section aria-label="Contas e segurança" className="flex flex-col gap-2.5">
        <h2 className="text-xs font-semibold text-on-surface-variant px-1">Contas e segurança</h2>

        <ul className="bg-surface-container-lowest rounded-[20px] p-2 shadow-bolso divide-y divide-surface-container">
          <li>
            <button
              type="button"
              onClick={() => setAccountsModalOpen(true)}
              className="w-full px-3 py-3 flex items-center justify-between gap-3 rounded-xl hover:bg-surface-container-low transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-surface-container-low text-on-surface-variant inline-flex items-center justify-center shrink-0">
                  <Landmark className="w-[18px] h-[18px]" aria-hidden="true" />
                </span>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-on-surface">Contas e cartões</span>
                  <span className="text-xs text-on-surface-variant">
                    {accounts.length} {accounts.length === 1 ? 'conta' : 'contas'} e{' '}
                    {cards.length} {cards.length === 1 ? 'cartão ativo' : 'cartões ativos'}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-[18px] h-[18px] text-on-surface-variant shrink-0" aria-hidden="true" />
            </button>
          </li>

          <li>
            <button
              type="button"
              onClick={() => setCategoriesModalOpen(true)}
              className="w-full px-3 py-3 flex items-center justify-between gap-3 rounded-xl hover:bg-surface-container-low transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-surface-container-low text-on-surface-variant inline-flex items-center justify-center shrink-0">
                  <Shapes className="w-[18px] h-[18px]" aria-hidden="true" />
                </span>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-on-surface">Categorias</span>
                  <span className="text-xs text-on-surface-variant">
                    {categories.length} categorias ({customCategoriesCount}{' '}
                    {customCategoriesCount === 1 ? 'personalizada' : 'personalizadas'})
                  </span>
                </div>
              </div>
              <ChevronRight className="w-[18px] h-[18px] text-on-surface-variant shrink-0" aria-hidden="true" />
            </button>
          </li>

          <li className="px-3 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-surface-container-low text-on-surface-variant inline-flex items-center justify-center shrink-0">
                <Lock className="w-[18px] h-[18px]" aria-hidden="true" />
              </span>
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-semibold text-on-surface">Bloqueio por PIN</span>
                <span className="text-xs text-on-surface-variant">
                  {pinConfigured
                    ? 'Pedir PIN ao abrir ou voltar ao app'
                    : 'Proteger acesso neste navegador'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {pinConfigured && (
                <button
                  type="button"
                  onClick={() => setPinModalMode('change')}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  Alterar
                </button>
              )}
              <Switch
                checked={pinConfigured}
                onChange={(next) => setPinModalMode(next ? 'setup' : 'disable')}
                label="Bloqueio por PIN"
              />
            </div>
          </li>
        </ul>
      </section>

      {/* Account Actions */}
      <section aria-label="Ações da conta" className="flex flex-col gap-3 pt-1">
        <button
          type="button"
          onClick={onSignOut}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-surface-container-low text-on-surface text-sm font-semibold hover:bg-surface-container transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Sair da conta</span>
        </button>

        <div className="flex items-center justify-center gap-6 pt-1">
          <button
            type="button"
            onClick={onResetAllData}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant hover:text-primary cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Restaurar exemplo</span>
          </button>

          <button
            type="button"
            onClick={() => setDeleteConfirmOpen(true)}
            className="text-xs font-semibold text-error hover:underline cursor-pointer"
          >
            Excluir meus dados
          </button>
        </div>
      </section>

      <EditProfileModal
        key={editProfileOpen ? 'edit-profile-open' : 'edit-profile-closed'}
        open={editProfileOpen}
        user={user}
        onClose={() => setEditProfileOpen(false)}
        onSave={onUpdateUser}
      />

      <ClosingDayModal
        open={closingModalOpen}
        closingDay={user.closingDay}
        onClose={() => setClosingModalOpen(false)}
        onSelect={(day) => onUpdateUser({ closingDay: day })}
      />

      <AccountsManagerModal
        open={accountsModalOpen}
        accounts={accounts}
        cards={cards}
        getAccountBalance={getAccountBalance}
        onClose={() => setAccountsModalOpen(false)}
        onEditAccount={onEditAccount}
        onDeleteAccount={onDeleteAccount}
        onEditCard={onEditCard}
        onDeleteCard={onDeleteCard}
        onNavigate={onNavigate}
      />

      <CategoriesManagerModal
        open={categoriesModalOpen}
        categories={categories}
        onClose={() => setCategoriesModalOpen(false)}
        onEditCategory={onEditCategory}
        onDeleteCategory={onDeleteCategory}
        onNavigate={onNavigate}
      />

      <ConfirmResetModal
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={() => {
          setDeleteConfirmOpen(false);
          onResetAllData();
          onSignOut();
        }}
      />

      <PinActionModal
        key={`pin-modal-${pinModalMode ?? 'closed'}`}
        mode={pinModalMode}
        currentHash={user.pinHash}
        currentSalt={user.pinSalt}
        onClose={() => setPinModalMode(null)}
        onSavePin={({ pinHash, pinSalt }) =>
          onUpdateUser({ pinLockEnabled: true, pinHash, pinSalt })
        }
        onDisablePin={() =>
          onUpdateUser({ pinLockEnabled: false, pinHash: undefined, pinSalt: undefined })
        }
      />
    </main>
  );
}
