import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppShell } from './components/AppShell';
import { DueAlertsModal } from './components/DueAlertsModal';
import { Toast } from './components/Modal';
import { PinLockOverlay } from './components/PinLockOverlay';
import { OfflineIndicator } from './components/PWAInstallControl';
import { useBolsoStore } from './hooks/useBolsoStore';
import { AddAccountScreen } from './screens/AddAccountScreen';
import { AddCardScreen } from './screens/AddCardScreen';
import { AddCategoryScreen } from './screens/AddCategoryScreen';
import { AddPlanScreen } from './screens/AddPlanScreen';
import { AddTransactionScreen } from './screens/AddTransactionScreen';
import { BudgetsScreen } from './screens/BudgetsScreen';
import { CardsScreen } from './screens/CardsScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { StatementScreen } from './screens/StatementScreen';
import type {
  Account,
  Budget,
  Category,
  CreditCard,
  Goal,
  ScreenId,
  Transaction,
  TransactionType,
} from './types/bolso';
import {
  buildAlertReadKey,
  buildAlertsDigestSignature,
  computeDueAlerts,
  getLocalTodayIsoDate,
  summarizeDueAlerts,
} from './utils/dueAlerts';
import { AVAILABLE_MONTHS } from './utils/format';
import {
  getNotificationPermission,
  markDailyDigestSent,
  requestNotificationPermission,
  shouldSendDailyDigest,
  showLocalPushNotification,
} from './utils/notifications';
import { hasPinConfigured } from './utils/pin';

export default function App() {
  const store = useBolsoStore();
  const [screen, setScreen] = useState<ScreenId>('dashboard');
  const [previousScreen, setPreviousScreen] = useState<ScreenId>('dashboard');
  const [isLocked, setIsLocked] = useState<boolean>(() => hasPinConfigured(store.state.user));
  const [alertsModalOpen, setAlertsModalOpen] = useState(false);
  const autoShownAlertsRef = useRef(false);

  // Contextual sub-screen params
  const [txInitialType, setTxInitialType] = useState<TransactionType>('despesa');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [planInitialMode, setPlanInitialMode] = useState<'budget' | 'goal'>('budget');
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [editingCard, setEditingCard] = useState<CreditCard | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [statementCategoryFilter, setStatementCategoryFilter] = useState<string>('todas');
  const [focusedCardId, setFocusedCardId] = useState<string | null>(null);

  const navigateTo = useCallback(
    (next: ScreenId) => {
      if (
        next === 'add-transaction' ||
        next === 'add-card' ||
        next === 'add-category' ||
        next === 'add-account' ||
        next === 'add-plan' ||
        next === 'settings'
      ) {
        if (screen !== next) {
          setPreviousScreen(screen);
        }
      }
      setScreen(next);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [screen]
  );

  const returnToOrigin = (fallback: ScreenId = 'dashboard') => {
    setScreen(
      previousScreen === 'statement' || previousScreen === 'cards' ? previousScreen : fallback
    );
  };

  const handleQuickAction = (type: TransactionType) => {
    setEditingTx(null);
    setTxInitialType(type);
    navigateTo('add-transaction');
  };

  const handleSelectTransaction = (tx: Transaction) => {
    setEditingTx(tx);
    setTxInitialType(tx.type);
    navigateTo('add-transaction');
  };

  const handleSaveTransaction = (payload: Omit<Transaction, 'id'>, existingId?: string) => {
    store.saveTransaction(payload, existingId);
    setEditingTx(null);
    returnToOrigin('dashboard');
  };

  const handleDeleteTransaction = (txId: string) => {
    store.deleteTransaction(txId);
    setEditingTx(null);
    returnToOrigin('dashboard');
  };

  const handleDeleteCategory = (categoryId: string) => {
    store.deleteCategory(categoryId);
    if (statementCategoryFilter === categoryId) {
      setStatementCategoryFilter('todas');
    }
  };

  const handleClearData = () => {
    store.clearTransactionsAndBalances();
    setStatementCategoryFilter('todas');
    setAlertsModalOpen(false);
    autoShownAlertsRef.current = false;
  };

  const handleResetAllData = () => {
    store.resetAllData();
    setStatementCategoryFilter('todas');
    setIsLocked(false);
    setAlertsModalOpen(false);
    autoShownAlertsRef.current = false;
  };

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && hasPinConfigured(store.state.user)) {
        setIsLocked(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [store.state.user]);

  const { state } = store;

  const dueAlerts = useMemo(() => {
    if (!state.user.dueReminders) return [];
    return computeDueAlerts({
      cards: state.cards,
      transactions: state.transactions,
      reminderDaysBefore: state.user.reminderDaysBefore,
    });
  }, [state.user.dueReminders, state.user.reminderDaysBefore, state.cards, state.transactions]);

  const unreadDueAlerts = useMemo(() => {
    const readSet = new Set(state.user.readAlertKeys);
    return dueAlerts.filter((alert) => !readSet.has(buildAlertReadKey(alert)));
  }, [dueAlerts, state.user.readAlertKeys]);

  // Open the due/overdue alerts pop-up once per app session when there are unread alerts
  useEffect(() => {
    if (isLocked || autoShownAlertsRef.current) return;
    autoShownAlertsRef.current = true;
    if (state.user.dueReminders && unreadDueAlerts.length > 0) {
      setAlertsModalOpen(true);
    }
  }, [isLocked, state.user.dueReminders, unreadDueAlerts.length]);

  // Send a deduplicated local push notification once per day for unread alerts
  useEffect(() => {
    if (
      isLocked ||
      !state.user.dueReminders ||
      !state.user.pushNotificationsEnabled ||
      unreadDueAlerts.length === 0 ||
      getNotificationPermission() !== 'granted'
    ) {
      return;
    }

    const todayIso = getLocalTodayIsoDate();
    const signature = buildAlertsDigestSignature(unreadDueAlerts, todayIso);
    if (!shouldSendDailyDigest(signature)) return;

    const { title, body } = summarizeDueAlerts(unreadDueAlerts, state.user.hideBalancesOnOpen);
    void showLocalPushNotification({ title, body, tag: 'bolso-due-alerts' }).then((sent) => {
      if (sent) {
        markDailyDigestSent(signature);
      }
    });
  }, [
    isLocked,
    state.user.dueReminders,
    state.user.pushNotificationsEnabled,
    state.user.hideBalancesOnOpen,
    unreadDueAlerts,
  ]);

  const handleMarkAlertRead = (alertKey: string) => {
    const next = Array.from(new Set([...state.user.readAlertKeys, alertKey])).slice(-200);
    store.updateUser({ readAlertKeys: next }, true);
  };

  const handleMarkAlertUnread = (alertKey: string) => {
    store.updateUser(
      { readAlertKeys: state.user.readAlertKeys.filter((key) => key !== alertKey) },
      true
    );
  };

  const handleMarkAllAlertsRead = (alertKeys: string[]) => {
    const next = Array.from(new Set([...state.user.readAlertKeys, ...alertKeys])).slice(-200);
    store.updateUser({ readAlertKeys: next }, true);
  };

  const handleEnablePushFromModal = async () => {
    const permission = await requestNotificationPermission();
    if (permission === 'granted') {
      store.updateUser({ pushNotificationsEnabled: true });
      if (unreadDueAlerts.length > 0) {
        const { title, body } = summarizeDueAlerts(unreadDueAlerts, state.user.hideBalancesOnOpen);
        const sent = await showLocalPushNotification({ title, body, tag: 'bolso-due-alerts' });
        if (sent) {
          markDailyDigestSent(buildAlertsDigestSignature(unreadDueAlerts, getLocalTodayIsoDate()));
        }
      }
    }
  };

  const canOfferPushInModal =
    state.user.dueReminders &&
    !state.user.pushNotificationsEnabled &&
    getNotificationPermission() === 'default';

  const backMeta: { title: string; target: ScreenId } = useMemo(() => {
    switch (screen) {
      case 'settings':
        return { title: 'Configurações', target: 'dashboard' };
      case 'add-transaction':
        return {
          title: editingTx ? 'Editar transação' : 'Nova transação',
          target:
            previousScreen === 'statement' || previousScreen === 'cards'
              ? previousScreen
              : 'dashboard',
        };
      case 'add-card':
        return {
          title: editingCard ? 'Editar cartão' : 'Novo cartão',
          target: previousScreen === 'settings' ? 'settings' : 'cards',
        };
      case 'add-category':
        return {
          title: editingCategory ? 'Editar categoria' : 'Nova categoria',
          target: previousScreen === 'settings' ? 'settings' : 'dashboard',
        };
      case 'add-account':
        return {
          title: editingAccount ? 'Editar conta' : 'Nova conta',
          target: previousScreen === 'settings' ? 'settings' : 'dashboard',
        };
      case 'add-plan':
        return {
          title: editingBudget
            ? 'Editar orçamento'
            : editingGoal
            ? 'Editar meta'
            : 'Novo planejamento',
          target: 'budgets',
        };
      default:
        return { title: '', target: 'dashboard' };
    }
  }, [
    screen,
    editingTx,
    editingBudget,
    editingGoal,
    editingAccount,
    editingCard,
    editingCategory,
    previousScreen,
  ]);

  if (isLocked && hasPinConfigured(state.user)) {
    return (
      <>
        <Toast message={store.toastMessage} />
        <OfflineIndicator />
        <PinLockOverlay
          user={state.user}
          pinHash={state.user.pinHash}
          pinSalt={state.user.pinSalt}
          onUnlock={(unlockedPinLength) => {
            if (unlockedPinLength && state.user.pinLength !== unlockedPinLength) {
              store.updateUser({ pinLength: unlockedPinLength }, true);
            }
            setIsLocked(false);
          }}
          onResetData={() => {
            handleResetAllData();
            setScreen('dashboard');
          }}
        />
      </>
    );
  }

  return (
    <>
      <Toast message={store.toastMessage} />
      <OfflineIndicator />

      <AppShell
        activeScreen={screen}
        user={state.user}
        onNavigate={navigateTo}
        onQuickAdd={() => handleQuickAction('despesa')}
        backTarget={backMeta.target}
        backTitle={backMeta.title}
      >
        {screen === 'dashboard' && (
          <DashboardScreen
            user={state.user}
            selectedMonth={store.selectedMonth}
            onSelectMonth={store.setSelectedMonth}
            hideBalances={store.hideBalances}
            onToggleHideBalances={store.toggleHideBalances}
            availableBalance={store.availableBalance}
            monthIncome={store.monthIncome}
            monthExpenses={store.monthExpenses}
            monthTransactions={store.monthTransactions}
            allTransactions={state.transactions}
            categories={state.categories}
            onNavigate={(next) => {
              if (next === 'statement') {
                setStatementCategoryFilter('todas');
              }
              navigateTo(next);
            }}
            onQuickAction={handleQuickAction}
            onSelectTransaction={handleSelectTransaction}
            onJumpToCategory={(catId) => {
              setStatementCategoryFilter(catId);
              navigateTo('statement');
            }}
            alertCount={unreadDueAlerts.length}
            onOpenAlerts={() => setAlertsModalOpen(true)}
          />
        )}

        {screen === 'statement' && (
          <StatementScreen
            selectedMonth={store.selectedMonth}
            onSelectMonth={store.setSelectedMonth}
            hideBalances={store.hideBalances}
            onToggleHideBalances={store.toggleHideBalances}
            transactions={state.transactions}
            categories={state.categories}
            initialCategoryFilter={statementCategoryFilter}
            onChangeCategoryFilter={setStatementCategoryFilter}
            onSelectTransaction={handleSelectTransaction}
            onOpenSettings={() => navigateTo('settings')}
          />
        )}

        {screen === 'budgets' && (
          <BudgetsScreen
            user={state.user}
            selectedMonth={store.selectedMonth}
            onSelectMonth={store.setSelectedMonth}
            hideBalances={store.hideBalances}
            onToggleHideBalances={store.toggleHideBalances}
            monthExpenses={store.monthExpenses}
            monthTransactions={store.monthTransactions}
            categories={state.categories}
            budgets={state.budgets}
            goals={state.goals}
            onOpenAddPlan={(initialMode) => {
              setEditingBudget(null);
              setEditingGoal(null);
              setPlanInitialMode(initialMode);
              navigateTo('add-plan');
            }}
            onEditBudget={(budget) => {
              setEditingGoal(null);
              setEditingBudget(budget);
              setPlanInitialMode('budget');
              navigateTo('add-plan');
            }}
            onDeleteBudget={store.deleteBudget}
            onEditGoal={(goal) => {
              setEditingBudget(null);
              setEditingGoal(goal);
              setPlanInitialMode('goal');
              navigateTo('add-plan');
            }}
            onDepositGoal={store.depositGoal}
            onDeleteGoal={store.deleteGoal}
            onUpdateGlobalLimit={(monthlyGlobalLimit) =>
              store.updateUser({ monthlyGlobalLimit })
            }
            onOpenSettings={() => navigateTo('settings')}
          />
        )}

        {screen === 'cards' && (
          <CardsScreen
            key={`cards-${focusedCardId ?? 'default'}`}
            initialCardId={focusedCardId}
            selectedMonth={store.selectedMonth}
            onSelectMonth={store.setSelectedMonth}
            hideBalances={store.hideBalances}
            onToggleHideBalances={store.toggleHideBalances}
            cards={state.cards}
            accounts={state.accounts}
            categories={state.categories}
            transactions={state.transactions}
            getAccountBalance={store.getAccountBalance}
            onPayInvoice={store.payInvoice}
            onOpenAddCard={() => {
              setEditingCard(null);
              navigateTo('add-card');
            }}
            onEditCard={(card) => {
              setEditingCard(card);
              navigateTo('add-card');
            }}
            onSelectTransaction={handleSelectTransaction}
            onOpenSettings={() => navigateTo('settings')}
          />
        )}

        {screen === 'settings' && (
          <SettingsScreen
            user={state.user}
            accounts={state.accounts}
            cards={state.cards}
            categories={state.categories}
            getAccountBalance={store.getAccountBalance}
            onUpdateUser={store.updateUser}
            onEditAccount={(account) => {
              setEditingAccount(account);
              navigateTo('add-account');
            }}
            onDeleteAccount={store.deleteAccount}
            onEditCard={(card) => {
              setEditingCard(card);
              navigateTo('add-card');
            }}
            onDeleteCard={store.deleteCard}
            onEditCategory={(category) => {
              setEditingCategory(category);
              navigateTo('add-category');
            }}
            onDeleteCategory={handleDeleteCategory}
            onNavigate={(next) => {
              if (next === 'add-account') setEditingAccount(null);
              if (next === 'add-card') setEditingCard(null);
              if (next === 'add-category') setEditingCategory(null);
              navigateTo(next);
            }}
            transactionCount={state.transactions.length}
            hasDataToClear={
              state.transactions.length > 0 ||
              state.accounts.some((a) => a.initialBalance !== 0) ||
              state.cards.some(
                (c) => c.previousBalance !== 0 || c.paidInvoiceMonths.length > 0
              ) ||
              state.goals.some((g) => g.currentAmount !== 0)
            }
            onClearData={handleClearData}
            onResetAllData={handleResetAllData}
          />
        )}

        {screen === 'add-transaction' && (
          <AddTransactionScreen
            initialType={txInitialType}
            editingTransaction={editingTx}
            categories={state.categories}
            accounts={state.accounts}
            cards={state.cards}
            onSave={handleSaveTransaction}
            onDelete={editingTx ? handleDeleteTransaction : undefined}
          />
        )}

        {screen === 'add-card' && (
          <AddCardScreen
            selectedMonth={store.selectedMonth}
            editingCard={editingCard}
            canDelete={state.cards.length > 1}
            accounts={state.accounts}
            getAccountBalance={store.getAccountBalance}
            onSave={(payload, existingId) => {
              store.saveCard(payload, existingId);
              setEditingCard(null);
              setScreen(previousScreen === 'settings' ? 'settings' : 'cards');
            }}
            onDelete={(cardId) => {
              store.deleteCard(cardId);
              setEditingCard(null);
              setScreen(previousScreen === 'settings' ? 'settings' : 'cards');
            }}
          />
        )}

        {screen === 'add-category' && (
          <AddCategoryScreen
            editingCategory={editingCategory}
            canDelete={Boolean(editingCategory && !editingCategory.isDefault)}
            onSave={(payload, existingId) => {
              store.saveCategory(payload, existingId);
              setEditingCategory(null);
              setScreen(previousScreen === 'settings' ? 'settings' : 'dashboard');
            }}
            onDelete={(categoryId) => {
              handleDeleteCategory(categoryId);
              setEditingCategory(null);
              setScreen(previousScreen === 'settings' ? 'settings' : 'dashboard');
            }}
          />
        )}

        {screen === 'add-account' && (
          <AddAccountScreen
            editingAccount={editingAccount}
            canDelete={state.accounts.length > 1}
            onSave={(payload, existingId) => {
              store.saveAccount(payload, existingId);
              setEditingAccount(null);
              setScreen(previousScreen === 'settings' ? 'settings' : 'dashboard');
            }}
            onDelete={(accountId) => {
              store.deleteAccount(accountId);
              setEditingAccount(null);
              setScreen(previousScreen === 'settings' ? 'settings' : 'dashboard');
            }}
          />
        )}

        {screen === 'add-plan' && (
          <AddPlanScreen
            initialMode={planInitialMode}
            editingBudget={editingBudget}
            editingGoal={editingGoal}
            categories={state.categories}
            accounts={state.accounts}
            onSaveBudget={(payload, existingId) => {
              store.saveBudget(payload, existingId);
              setEditingBudget(null);
              setEditingGoal(null);
              setScreen('budgets');
            }}
            onSaveGoal={(payload, existingId) => {
              store.saveGoal(payload, existingId);
              setEditingBudget(null);
              setEditingGoal(null);
              setScreen('budgets');
            }}
            onDeleteBudget={(budgetId) => {
              store.deleteBudget(budgetId);
              setEditingBudget(null);
              setScreen('budgets');
            }}
            onDeleteGoal={(goalId) => {
              store.deleteGoal(goalId);
              setEditingGoal(null);
              setScreen('budgets');
            }}
          />
        )}
      </AppShell>

      <DueAlertsModal
        open={alertsModalOpen}
        alerts={dueAlerts}
        readAlertKeys={state.user.readAlertKeys}
        hideBalances={store.hideBalances}
        canOfferPush={canOfferPushInModal}
        onClose={() => setAlertsModalOpen(false)}
        onMarkBillPaid={store.markTransactionPaid}
        onOpenInvoice={(cardId, monthKey) => {
          setFocusedCardId(cardId);
          if (AVAILABLE_MONTHS.some((m) => m.key === monthKey)) {
            store.setSelectedMonth(monthKey);
          }
          setAlertsModalOpen(false);
          navigateTo('cards');
        }}
        onMarkAlertRead={handleMarkAlertRead}
        onMarkAlertUnread={handleMarkAlertUnread}
        onMarkAllRead={handleMarkAllAlertsRead}
        onEnablePush={() => void handleEnablePushFromModal()}
      />
    </>
  );
}
