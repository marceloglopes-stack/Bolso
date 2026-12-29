import { createInitialState } from '../data/seed';
import type {
  Account,
  AppState,
  Budget,
  Category,
  CreditCard,
  Goal,
  Transaction,
} from '../types/bolso';
import { isValidPinLength } from './pin';

export const STORAGE_KEY = 'bolso_app_state_v1';

let idCounter = 0;

export function generateId(prefix: string): string {
  const safePrefix = prefix.trim() || 'item';
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${safePrefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  idCounter += 1;
  return `${safePrefix}-${Date.now().toString(36)}-${idCounter.toString(36)}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function filterValidEntities<T>(
  value: unknown,
  validator: (item: Record<string, unknown>) => boolean
): T[] | null {
  if (!Array.isArray(value)) return null;
  return value.filter((item): item is T => isRecord(item) && isNonEmptyString(item.id) && validator(item));
}

const isValidAccount = (item: Record<string, unknown>) =>
  typeof item.name === 'string' &&
  isFiniteNumber(item.initialBalance) &&
  typeof item.includeInDashboard === 'boolean';

const isValidCard = (item: Record<string, unknown>) =>
  typeof item.name === 'string' &&
  isFiniteNumber(item.limit) &&
  isFiniteNumber(item.closingDay) &&
  isFiniteNumber(item.dueDay) &&
  isFiniteNumber(item.previousBalance) &&
  Array.isArray(item.paidInvoiceMonths);

const isValidCategory = (item: Record<string, unknown>) =>
  typeof item.name === 'string' && (item.type === 'despesa' || item.type === 'receita');

const isValidTransaction = (item: Record<string, unknown>) =>
  (item.type === 'despesa' || item.type === 'receita' || item.type === 'transferencia') &&
  isFiniteNumber(item.amount) &&
  typeof item.description === 'string' &&
  typeof item.date === 'string' &&
  typeof item.categoryId === 'string' &&
  typeof item.accountId === 'string' &&
  (item.accountKind === 'account' || item.accountKind === 'card');

const isValidBudget = (item: Record<string, unknown>) =>
  typeof item.categoryId === 'string' && isFiniteNumber(item.monthlyLimit);

const isValidGoal = (item: Record<string, unknown>) =>
  typeof item.name === 'string' &&
  isFiniteNumber(item.targetAmount) &&
  isFiniteNumber(item.currentAmount);

export function loadInitialState(): AppState {
  const fallback = createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || !isRecord(parsed.user)) {
      return fallback;
    }

    const accounts = filterValidEntities<Account>(parsed.accounts, isValidAccount);
    const transactions = filterValidEntities<Transaction>(parsed.transactions, isValidTransaction);
    if (!accounts || !transactions) {
      return fallback;
    }

    const cards = filterValidEntities<CreditCard>(parsed.cards, isValidCard);
    const categories = filterValidEntities<Category>(parsed.categories, isValidCategory);
    const budgets = filterValidEntities<Budget>(parsed.budgets, isValidBudget);
    const goals = filterValidEntities<Goal>(parsed.goals, isValidGoal);

    const userCandidate = parsed.user;
    const pinHash = isNonEmptyString(userCandidate.pinHash) ? userCandidate.pinHash : undefined;
    const pinSalt = isNonEmptyString(userCandidate.pinSalt) ? userCandidate.pinSalt : undefined;
    const hasValidPinCreds = userCandidate.pinLockEnabled === true && Boolean(pinHash && pinSalt);
    const biometricCredentialId =
      typeof userCandidate.biometricCredentialId === 'string' &&
      /^[A-Za-z0-9\-_]+$/.test(userCandidate.biometricCredentialId)
        ? userCandidate.biometricCredentialId
        : undefined;

    const mergedUser = {
      ...fallback.user,
      name: typeof userCandidate.name === 'string' ? userCandidate.name : fallback.user.name,
      email: typeof userCandidate.email === 'string' ? userCandidate.email : fallback.user.email,
      initials:
        typeof userCandidate.initials === 'string'
          ? userCandidate.initials
          : fallback.user.initials,
      monthlyGlobalLimit:
        isFiniteNumber(userCandidate.monthlyGlobalLimit) && userCandidate.monthlyGlobalLimit > 0
          ? userCandidate.monthlyGlobalLimit
          : fallback.user.monthlyGlobalLimit,
      closingDay:
        isFiniteNumber(userCandidate.closingDay) &&
        Number.isInteger(userCandidate.closingDay) &&
        userCandidate.closingDay >= 1 &&
        userCandidate.closingDay <= 31
          ? userCandidate.closingDay
          : fallback.user.closingDay,
      hideBalancesOnOpen:
        typeof userCandidate.hideBalancesOnOpen === 'boolean'
          ? userCandidate.hideBalancesOnOpen
          : fallback.user.hideBalancesOnOpen,
      dueReminders:
        typeof userCandidate.dueReminders === 'boolean'
          ? userCandidate.dueReminders
          : fallback.user.dueReminders,
      reminderDaysBefore:
        isFiniteNumber(userCandidate.reminderDaysBefore) &&
        Number.isInteger(userCandidate.reminderDaysBefore) &&
        userCandidate.reminderDaysBefore >= 1 &&
        userCandidate.reminderDaysBefore <= 30
          ? userCandidate.reminderDaysBefore
          : fallback.user.reminderDaysBefore,
      pushNotificationsEnabled:
        typeof userCandidate.pushNotificationsEnabled === 'boolean'
          ? userCandidate.pushNotificationsEnabled
          : fallback.user.pushNotificationsEnabled,
      readAlertKeys: Array.isArray(userCandidate.readAlertKeys)
        ? Array.from(
            new Set(
              userCandidate.readAlertKeys.filter((item): item is string => isNonEmptyString(item))
            )
          ).slice(-200)
        : fallback.user.readAlertKeys,
      pinHash,
      pinSalt,
      pinLockEnabled: hasValidPinCreds,
      pinLength:
        hasValidPinCreds && isValidPinLength(userCandidate.pinLength)
          ? userCandidate.pinLength
          : undefined,
      biometricCredentialId,
      biometricEnabled:
        userCandidate.biometricEnabled === true &&
        hasValidPinCreds &&
        Boolean(biometricCredentialId),
      darkMode:
        typeof userCandidate.darkMode === 'boolean'
          ? userCandidate.darkMode
          : fallback.user.darkMode,
    };

    return {
      user: mergedUser,
      accounts: accounts.length > 0 ? accounts : fallback.accounts,
      cards: cards ?? fallback.cards,
      categories: categories && categories.length > 0 ? categories : fallback.categories,
      transactions,
      budgets: budgets ?? fallback.budgets,
      goals: goals ?? fallback.goals,
    };
  } catch {
    return fallback;
  }
}

export function saveStateToStorage(state: AppState): { ok: boolean } {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export function removeStoredState(): { ok: boolean } {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
