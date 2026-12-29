import { useEffect, useState } from 'react';
import {
  Bell,
  BellRing,
  Calendar,
  ChevronRight,
  EyeOff,
  Fingerprint,
  Landmark,
  Lock,
  Moon,
  RotateCcw,
  Shapes,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { ReminderDaysModal } from '../components/DueAlertsModal';
import { Switch } from '../components/Modal';
import { PinActionModal, type PinModalMode } from '../components/PinModals';
import { PWAInstallSettingsRow } from '../components/PWAInstallControl';
import {
  AccountsManagerModal,
  CategoriesManagerModal,
  ClosingDayModal,
  ConfirmClearDataModal,
  ConfirmResetModal,
  EditProfileModal,
} from '../components/SettingsModals';
import type { Account, Category, CreditCard, ScreenId, UserProfile } from '../types/bolso';
import {
  enrollBiometricCredential,
  hasBiometricConfigured,
  isPlatformBiometricAvailable,
} from '../utils/biometric';
import {
  getNotificationPermission,
  requestNotificationPermission,
  showLocalPushNotification,
  type NotificationPermissionState,
} from '../utils/notifications';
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
  transactionCount: number;
  hasDataToClear: boolean;
  onClearData: () => void;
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
  transactionCount,
  hasDataToClear,
  onClearData,
  onResetAllData,
}: SettingsScreenProps) {
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [closingModalOpen, setClosingModalOpen] = useState(false);
  const [accountsModalOpen, setAccountsModalOpen] = useState(false);
  const [categoriesModalOpen, setCategoriesModalOpen] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [pinModalMode, setPinModalMode] = useState<PinModalMode>(null);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricBusy, setBiometricBusy] = useState(false);
  const [biometricError, setBiometricError] = useState<string | null>(null);
  const [reminderDaysOpen, setReminderDaysOpen] = useState(false);
  const [pushPermission, setPushPermission] = useState<NotificationPermissionState>(() =>
    getNotificationPermission()
  );
  const [pushBusy, setPushBusy] = useState(false);
  const [pushMessage, setPushMessage] = useState<string | null>(null);

  const pinConfigured = hasPinConfigured(user);
  const biometricConfigured = hasBiometricConfigured(user);
  const pushActive = user.pushNotificationsEnabled && pushPermission === 'granted';
  const customCategoriesCount = categories.filter((c) => !c.isDefault).length;

  useEffect(() => {
    let active = true;
    void isPlatformBiometricAvailable().then((available) => {
      if (active) setBiometricAvailable(available);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleBiometric = async (next: boolean) => {
    if (biometricBusy) return;
    setBiometricError(null);

    if (!next) {
      onUpdateUser({ biometricEnabled: false, biometricCredentialId: undefined });
      return;
    }

    if (!pinConfigured) {
      setBiometricError('Ative o bloqueio por PIN antes de usar biometria.');
      return;
    }

    setBiometricBusy(true);
    try {
      const result = await enrollBiometricCredential(user.name);
      if (result.ok) {
        onUpdateUser({ biometricEnabled: true, biometricCredentialId: result.credentialId });
      } else {
        setBiometricError(result.message);
      }
    } finally {
      setBiometricBusy(false);
    }
  };

  const handleTogglePush = async (next: boolean) => {
    if (pushBusy) return;
    setPushMessage(null);

    if (!next) {
      onUpdateUser({ pushNotificationsEnabled: false });
      return;
    }

    setPushBusy(true);
    try {
      const permission = await requestNotificationPermission();
      setPushPermission(permission);
      if (permission === 'granted') {
        onUpdateUser({ pushNotificationsEnabled: true });
        await showLocalPushNotification({
          title: 'Bolso · Notificações ativadas',
          body: 'Você receberá avisos locais de vencimentos e atrasos ao abrir o app.',
          tag: 'bolso-push-enabled',
        });
      } else if (permission === 'denied') {
        onUpdateUser({ pushNotificationsEnabled: false });
        setPushMessage('Permissão bloqueada. Libere nas configurações do navegador.');
      } else if (permission === 'unsupported') {
        setPushMessage('Notificações indisponíveis neste navegador.');
      }
    } finally {
      setPushBusy(false);
    }
  };

  const handleTestPush = async () => {
    setPushMessage(null);
    const sent = await showLocalPushNotification({
      title: 'Bolso · Teste de alerta',
      body: 'As notificações locais de vencimento estão funcionando neste dispositivo.',
      tag: 'bolso-push-test',
    });
    if (!sent) {
      setPushMessage('Não foi possível exibir a notificação de teste.');
    }
  };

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
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-semibold text-on-surface">Lembretes de vencimento</span>
                <span className="text-xs text-on-surface-variant">
                  {user.dueReminders
                    ? user.reminderDaysBefore === 1
                      ? 'Avisar 1 dia antes'
                      : `Avisar ${user.reminderDaysBefore} dias antes`
                    : 'Pop-up de alertas desativado'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {user.dueReminders && (
                <button
                  type="button"
                  onClick={() => setReminderDaysOpen(true)}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  Prazo
                </button>
              )}
              <Switch
                checked={user.dueReminders}
                onChange={(next) => onUpdateUser({ dueReminders: next })}
                label="Lembretes de vencimento"
              />
            </div>
          </li>

          <li className="px-3 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-surface-container-low text-on-surface-variant inline-flex items-center justify-center shrink-0">
                <BellRing className="w-[18px] h-[18px]" aria-hidden="true" />
              </span>
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-semibold text-on-surface">
                  Notificações no dispositivo
                </span>
                <span className="text-xs text-on-surface-variant">
                  {pushPermission === 'unsupported'
                    ? 'Indisponível neste navegador'
                    : pushPermission === 'denied'
                    ? 'Bloqueadas nas permissões do navegador'
                    : pushActive
                    ? 'Alertas locais ativos ao abrir o app'
                    : 'Receber push local de vencimentos e atrasos'}
                </span>
                {pushMessage && (
                  <span role="alert" aria-live="polite" className="text-xs font-medium text-error mt-1">
                    {pushMessage}
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {pushActive && (
                <button
                  type="button"
                  onClick={() => void handleTestPush()}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  Testar
                </button>
              )}
              <Switch
                checked={pushActive}
                disabled={
                  pushBusy || pushPermission === 'unsupported' || pushPermission === 'denied'
                }
                onChange={(next) => void handleTogglePush(next)}
                label="Notificações no dispositivo"
              />
            </div>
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

          <li className="px-3 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-surface-container-low text-on-surface-variant inline-flex items-center justify-center shrink-0">
                <Fingerprint className="w-[18px] h-[18px]" aria-hidden="true" />
              </span>
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-semibold text-on-surface">
                  Desbloquear com biometria
                </span>
                <span className="text-xs text-on-surface-variant">
                  {!pinConfigured
                    ? 'Ative o bloqueio por PIN primeiro'
                    : !biometricAvailable
                    ? 'Indisponível neste dispositivo ou navegador'
                    : biometricConfigured
                    ? 'Ativa neste dispositivo (com PIN reserva)'
                    : 'Face ID ou digital neste dispositivo'}
                </span>
                {biometricError && (
                  <span role="alert" aria-live="polite" className="text-xs font-medium text-error mt-1">
                    {biometricError}
                  </span>
                )}
              </div>
            </div>
            <Switch
              checked={biometricConfigured}
              disabled={biometricBusy || !pinConfigured || (!biometricAvailable && !biometricConfigured)}
              onChange={(next) => void handleToggleBiometric(next)}
              label="Desbloquear com biometria"
            />
          </li>
        </ul>
      </section>

      {/* Data Management */}
      <section aria-label="Gerenciamento de dados" className="flex flex-col gap-2.5">
        <h2 className="text-xs font-semibold text-on-surface-variant px-1">Dados do aplicativo</h2>

        <ul className="bg-surface-container-lowest rounded-[20px] p-2 shadow-bolso divide-y divide-surface-container">
          <li>
            <button
              type="button"
              disabled={!hasDataToClear}
              onClick={() => setClearConfirmOpen(true)}
              className="w-full px-3 py-3 flex items-center justify-between gap-3 rounded-xl hover:bg-surface-container-low disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-error-container/30 text-error inline-flex items-center justify-center shrink-0">
                  <Trash2 className="w-[18px] h-[18px]" aria-hidden="true" />
                </span>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-semibold text-on-surface">
                    Limpar lançamentos
                  </span>
                  <span className="text-xs text-on-surface-variant">
                    {!hasDataToClear
                      ? 'Base já está zerada'
                      : transactionCount > 0
                      ? `Zera ${transactionCount === 1 ? '1 lançamento' : `${transactionCount} lançamentos`} e saldos iniciais`
                      : 'Zera saldos iniciais, faturas e metas'}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-[18px] h-[18px] text-on-surface-variant shrink-0" aria-hidden="true" />
            </button>
          </li>

          <li>
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="w-full px-3 py-3 flex items-center justify-between gap-3 rounded-xl hover:bg-surface-container-low transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-surface-container-low text-primary inline-flex items-center justify-center shrink-0">
                  <RotateCcw className="w-[18px] h-[18px]" aria-hidden="true" />
                </span>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-semibold text-on-surface">
                    Restaurar base de exemplo
                  </span>
                  <span className="text-xs text-on-surface-variant">
                    Carrega novamente os dados de demonstração
                  </span>
                </div>
              </div>
              <ChevronRight className="w-[18px] h-[18px] text-on-surface-variant shrink-0" aria-hidden="true" />
            </button>
          </li>
        </ul>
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

      <ConfirmClearDataModal
        open={clearConfirmOpen}
        transactionCount={transactionCount}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={() => {
          setClearConfirmOpen(false);
          onClearData();
          onNavigate('dashboard');
        }}
      />

      <ConfirmResetModal
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          setResetConfirmOpen(false);
          onResetAllData();
          onNavigate('dashboard');
        }}
      />

      <PinActionModal
        key={`pin-modal-${pinModalMode ?? 'closed'}`}
        mode={pinModalMode}
        currentHash={user.pinHash}
        currentSalt={user.pinSalt}
        onClose={() => setPinModalMode(null)}
        onSavePin={({ pinHash, pinSalt, pinLength }) =>
          onUpdateUser({ pinLockEnabled: true, pinHash, pinSalt, pinLength })
        }
        onDisablePin={() => {
          setBiometricError(null);
          onUpdateUser({
            pinLockEnabled: false,
            pinHash: undefined,
            pinSalt: undefined,
            pinLength: undefined,
            biometricEnabled: false,
            biometricCredentialId: undefined,
          });
        }}
      />

      <ReminderDaysModal
        open={reminderDaysOpen}
        daysBefore={user.reminderDaysBefore}
        onClose={() => setReminderDaysOpen(false)}
        onSelect={(days) => onUpdateUser({ reminderDaysBefore: days })}
      />
    </main>
  );
}
