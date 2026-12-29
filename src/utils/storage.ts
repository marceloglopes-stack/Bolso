import { INITIAL_STATE } from '../data/seed';
import type { AppState } from '../types/bolso';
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

function isValidEntityArray<T>(value: unknown): value is T[] {
  return Array.isArray(value) && value.every((item) => isRecord(item) && typeof item.id === 'string');
}

export function loadInitialState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw);
    if (
      !isRecord(parsed) ||
      !isRecord(parsed.user) ||
      !isValidEntityArray<AppState['accounts'][number]>(parsed.accounts) ||
      !isValidEntityArray<AppState['transactions'][number]>(parsed.transactions)
    ) {
      return INITIAL_STATE;
    }

    const userCandidate = parsed.user;
    const mergedUser = {
      ...INITIAL_STATE.user,
      name: typeof userCandidate.name === 'string' ? userCandidate.name : INITIAL_STATE.user.name,
      email: typeof userCandidate.email === 'string' ? userCandidate.email : INITIAL_STATE.user.email,
      initials:
        typeof userCandidate.initials === 'string'
          ? userCandidate.initials
          : INITIAL_STATE.user.initials,
      monthlyGlobalLimit:
        typeof userCandidate.monthlyGlobalLimit === 'number' &&
        Number.isFinite(userCandidate.monthlyGlobalLimit) &&
        userCandidate.monthlyGlobalLimit > 0
          ? userCandidate.monthlyGlobalLimit
          : INITIAL_STATE.user.monthlyGlobalLimit,
      closingDay:
        typeof userCandidate.closingDay === 'number' &&
        Number.isInteger(userCandidate.closingDay) &&
        userCandidate.closingDay >= 1 &&
        userCandidate.closingDay <= 31
          ? userCandidate.closingDay
          : INITIAL_STATE.user.closingDay,
      hideBalancesOnOpen:
        typeof userCandidate.hideBalancesOnOpen === 'boolean'
          ? userCandidate.hideBalancesOnOpen
          : INITIAL_STATE.user.hideBalancesOnOpen,
      dueReminders:
        typeof userCandidate.dueReminders === 'boolean'
          ? userCandidate.dueReminders
          : INITIAL_STATE.user.dueReminders,
      reminderDaysBefore:
        typeof userCandidate.reminderDaysBefore === 'number' &&
        Number.isInteger(userCandidate.reminderDaysBefore) &&
        userCandidate.reminderDaysBefore >= 1 &&
        userCandidate.reminderDaysBefore <= 30
          ? userCandidate.reminderDaysBefore
          : INITIAL_STATE.user.reminderDaysBefore,
      pushNotificationsEnabled:
        typeof userCandidate.pushNotificationsEnabled === 'boolean'
          ? userCandidate.pushNotificationsEnabled
          : INITIAL_STATE.user.pushNotificationsEnabled,
      readAlertKeys: Array.isArray(userCandidate.readAlertKeys)
        ? Array.from(
            new Set(
              userCandidate.readAlertKeys.filter(
                (item): item is string => typeof item === 'string' && item.length > 0
              )
            )
          ).slice(-200)
        : INITIAL_STATE.user.readAlertKeys,
      pinHash:
        typeof userCandidate.pinHash === 'string' && userCandidate.pinHash.length > 0
          ? userCandidate.pinHash
          : undefined,
      pinSalt:
        typeof userCandidate.pinSalt === 'string' && userCandidate.pinSalt.length > 0
          ? userCandidate.pinSalt
          : undefined,
      pinLockEnabled:
        userCandidate.pinLockEnabled === true &&
        typeof userCandidate.pinHash === 'string' &&
        userCandidate.pinHash.length > 0 &&
        typeof userCandidate.pinSalt === 'string' &&
        userCandidate.pinSalt.length > 0,
      pinLength:
        userCandidate.pinLockEnabled === true &&
        typeof userCandidate.pinHash === 'string' &&
        userCandidate.pinHash.length > 0 &&
        typeof userCandidate.pinSalt === 'string' &&
        userCandidate.pinSalt.length > 0 &&
        isValidPinLength(userCandidate.pinLength)
          ? userCandidate.pinLength
          : undefined,
      biometricCredentialId:
        typeof userCandidate.biometricCredentialId === 'string' &&
        /^[A-Za-z0-9\-_]+$/.test(userCandidate.biometricCredentialId)
          ? userCandidate.biometricCredentialId
          : undefined,
      biometricEnabled:
        userCandidate.biometricEnabled === true &&
        userCandidate.pinLockEnabled === true &&
        typeof userCandidate.pinHash === 'string' &&
        userCandidate.pinHash.length > 0 &&
        typeof userCandidate.pinSalt === 'string' &&
        userCandidate.pinSalt.length > 0 &&
        typeof userCandidate.biometricCredentialId === 'string' &&
        /^[A-Za-z0-9\-_]+$/.test(userCandidate.biometricCredentialId),
      darkMode:
        typeof userCandidate.darkMode === 'boolean'
          ? userCandidate.darkMode
          : INITIAL_STATE.user.darkMode,
    };

    return {
      user: mergedUser,
      accounts: parsed.accounts.length > 0 ? parsed.accounts : INITIAL_STATE.accounts,
      cards: isValidEntityArray<AppState['cards'][number]>(parsed.cards)
        ? parsed.cards
        : INITIAL_STATE.cards,
      categories:
        isValidEntityArray<AppState['categories'][number]>(parsed.categories) &&
        parsed.categories.length > 0
          ? parsed.categories
          : INITIAL_STATE.categories,
      transactions: parsed.transactions,
      budgets: isValidEntityArray<AppState['budgets'][number]>(parsed.budgets)
        ? parsed.budgets
        : INITIAL_STATE.budgets,
      goals: isValidEntityArray<AppState['goals'][number]>(parsed.goals)
        ? parsed.goals
        : INITIAL_STATE.goals,
    };
  } catch {
    return INITIAL_STATE;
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
