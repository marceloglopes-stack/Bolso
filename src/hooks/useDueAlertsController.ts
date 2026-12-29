import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CreditCard, Transaction, UserProfile } from '../types/bolso';
import {
  buildAlertReadKey,
  buildAlertsDigestSignature,
  computeDueAlerts,
  summarizeDueAlerts,
} from '../utils/dueAlerts';
import { getTodayIsoDate } from '../utils/format';
import {
  getNotificationPermission,
  markDailyDigestSent,
  requestNotificationPermission,
  shouldSendDailyDigest,
  showLocalPushNotification,
} from '../utils/notifications';

interface UseDueAlertsControllerParams {
  user: UserProfile;
  cards: CreditCard[];
  transactions: Transaction[];
  isLocked: boolean;
  onUpdateUser: (patch: Partial<UserProfile>, silent?: boolean) => void;
}

export function useDueAlertsController({
  user,
  cards,
  transactions,
  isLocked,
  onUpdateUser,
}: UseDueAlertsControllerParams) {
  const [alertsModalOpen, setAlertsModalOpen] = useState(false);
  const autoShownAlertsRef = useRef(false);

  const dueAlerts = useMemo(() => {
    if (!user.dueReminders) return [];
    return computeDueAlerts({
      cards,
      transactions,
      reminderDaysBefore: user.reminderDaysBefore,
    });
  }, [user.dueReminders, user.reminderDaysBefore, cards, transactions]);

  const unreadDueAlerts = useMemo(() => {
    const readSet = new Set(user.readAlertKeys);
    return dueAlerts.filter((alert) => !readSet.has(buildAlertReadKey(alert)));
  }, [dueAlerts, user.readAlertKeys]);

  // Open the due/overdue alerts pop-up once per app session when there are unread alerts
  useEffect(() => {
    if (isLocked || autoShownAlertsRef.current) return;
    autoShownAlertsRef.current = true;
    if (user.dueReminders && unreadDueAlerts.length > 0) {
      setAlertsModalOpen(true);
    }
  }, [isLocked, user.dueReminders, unreadDueAlerts.length]);

  // Send a deduplicated local push notification once per day for unread alerts
  useEffect(() => {
    if (
      isLocked ||
      !user.dueReminders ||
      !user.pushNotificationsEnabled ||
      unreadDueAlerts.length === 0 ||
      getNotificationPermission() !== 'granted'
    ) {
      return;
    }

    const signature = buildAlertsDigestSignature(unreadDueAlerts, getTodayIsoDate());
    if (!shouldSendDailyDigest(signature)) return;

    const { title, body } = summarizeDueAlerts(unreadDueAlerts, user.hideBalancesOnOpen);
    void showLocalPushNotification({ title, body, tag: 'bolso-due-alerts' }).then((sent) => {
      if (sent) markDailyDigestSent(signature);
    });
  }, [
    isLocked,
    user.dueReminders,
    user.pushNotificationsEnabled,
    user.hideBalancesOnOpen,
    unreadDueAlerts,
  ]);

  const markAlertRead = useCallback(
    (alertKey: string) => {
      const next = Array.from(new Set([...user.readAlertKeys, alertKey])).slice(-200);
      onUpdateUser({ readAlertKeys: next }, true);
    },
    [user.readAlertKeys, onUpdateUser]
  );

  const markAlertUnread = useCallback(
    (alertKey: string) => {
      onUpdateUser(
        { readAlertKeys: user.readAlertKeys.filter((key) => key !== alertKey) },
        true
      );
    },
    [user.readAlertKeys, onUpdateUser]
  );

  const markAllAlertsRead = useCallback(
    (alertKeys: string[]) => {
      const next = Array.from(new Set([...user.readAlertKeys, ...alertKeys])).slice(-200);
      onUpdateUser({ readAlertKeys: next }, true);
    },
    [user.readAlertKeys, onUpdateUser]
  );

  const enablePushFromModal = useCallback(async () => {
    const permission = await requestNotificationPermission();
    if (permission !== 'granted') return;
    onUpdateUser({ pushNotificationsEnabled: true });
    if (unreadDueAlerts.length === 0) return;

    const { title, body } = summarizeDueAlerts(unreadDueAlerts, user.hideBalancesOnOpen);
    const sent = await showLocalPushNotification({ title, body, tag: 'bolso-due-alerts' });
    if (sent) {
      markDailyDigestSent(buildAlertsDigestSignature(unreadDueAlerts, getTodayIsoDate()));
    }
  }, [onUpdateUser, unreadDueAlerts, user.hideBalancesOnOpen]);

  const resetAutoPrompt = useCallback(() => {
    setAlertsModalOpen(false);
    autoShownAlertsRef.current = false;
  }, []);

  const canOfferPushInModal =
    user.dueReminders &&
    !user.pushNotificationsEnabled &&
    getNotificationPermission() === 'default';

  return {
    dueAlerts,
    unreadDueAlerts,
    alertsModalOpen,
    setAlertsModalOpen,
    canOfferPushInModal,
    markAlertRead,
    markAlertUnread,
    markAllAlertsRead,
    enablePushFromModal,
    resetAutoPrompt,
  };
}
