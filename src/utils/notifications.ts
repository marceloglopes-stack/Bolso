const PUSH_DIGEST_STORAGE_KEY = 'bolso_last_push_digest_v1';

export type NotificationPermissionState = NotificationPermission | 'unsupported';

export function isNotificationSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.isSecureContext &&
    'Notification' in window
  );
}

export function getNotificationPermission(): NotificationPermissionState {
  if (!isNotificationSupported()) return 'unsupported';
  return window.Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    return await window.Notification.requestPermission();
  } catch {
    return window.Notification.permission;
  }
}

export async function showLocalPushNotification(params: {
  title: string;
  body: string;
  tag?: string;
}): Promise<boolean> {
  if (getNotificationPermission() !== 'granted') return false;

  const options: NotificationOptions = {
    body: params.body,
    icon: './pwa-192x192.png',
    badge: './pwa-192x192.png',
    tag: params.tag ?? 'bolso-due-alerts',
    lang: 'pt-BR',
  };

  try {
    if ('serviceWorker' in navigator) {
      const registration = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 1500)),
      ]);
      if (registration && typeof registration.showNotification === 'function') {
        await registration.showNotification(params.title, options);
        return true;
      }
    }
  } catch {
    // Fallback to window Notification below
  }

  try {
    new window.Notification(params.title, options);
    return true;
  } catch {
    return false;
  }
}

export function shouldSendDailyDigest(signature: string): boolean {
  try {
    return window.localStorage.getItem(PUSH_DIGEST_STORAGE_KEY) !== signature;
  } catch {
    return false;
  }
}

export function markDailyDigestSent(signature: string): void {
  try {
    window.localStorage.setItem(PUSH_DIGEST_STORAGE_KEY, signature);
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}

export function clearDailyDigest(): void {
  try {
    window.localStorage.removeItem(PUSH_DIGEST_STORAGE_KEY);
  } catch {
    // Ignore storage access failures
  }
}
