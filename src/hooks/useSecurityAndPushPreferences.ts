import { useEffect, useState } from 'react';
import type { UserProfile } from '../types/bolso';
import {
  enrollBiometricCredential,
  isPlatformBiometricAvailable,
} from '../utils/biometric';
import {
  getNotificationPermission,
  requestNotificationPermission,
  showLocalPushNotification,
  type NotificationPermissionState,
} from '../utils/notifications';

interface UseSecurityAndPushPreferencesParams {
  user: UserProfile;
  pinConfigured: boolean;
  onUpdateUser: (patch: Partial<UserProfile>) => void;
}

export function useSecurityAndPushPreferences({
  user,
  pinConfigured,
  onUpdateUser,
}: UseSecurityAndPushPreferencesParams) {
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricBusy, setBiometricBusy] = useState(false);
  const [biometricError, setBiometricError] = useState<string | null>(null);
  const [pushPermission, setPushPermission] = useState<NotificationPermissionState>(() =>
    getNotificationPermission()
  );
  const [pushBusy, setPushBusy] = useState(false);
  const [pushMessage, setPushMessage] = useState<string | null>(null);

  const pushActive = user.pushNotificationsEnabled && pushPermission === 'granted';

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

  const clearBiometricError = () => setBiometricError(null);

  return {
    biometricAvailable,
    biometricBusy,
    biometricError,
    clearBiometricError,
    handleToggleBiometric,
    pushPermission,
    pushBusy,
    pushMessage,
    pushActive,
    handleTogglePush,
    handleTestPush,
  };
}
