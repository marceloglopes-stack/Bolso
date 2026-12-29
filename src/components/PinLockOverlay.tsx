import { useCallback, useEffect, useState } from 'react';
import { Delete, Fingerprint, Lock, RotateCcw, Wallet } from 'lucide-react';
import type { UserProfile } from '../types/bolso';
import {
  hasBiometricConfigured,
  isPlatformBiometricAvailable,
  verifyBiometricCredential,
} from '../utils/biometric';
import {
  MAX_PIN_LENGTH,
  MIN_PIN_LENGTH,
  isValidPin,
  isValidPinLength,
  verifyPin,
} from '../utils/pin';

interface PinLockOverlayProps {
  user: UserProfile;
  pinHash: string;
  pinSalt: string;
  onUnlock: (unlockedPinLength?: number) => void;
  onResetData: () => void;
}

const KEYPAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

export function PinLockOverlay({
  user,
  pinHash,
  pinSalt,
  onUnlock,
  onResetData,
}: PinLockOverlayProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyingBiometric, setVerifyingBiometric] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  const biometricReady = hasBiometricConfigured(user) && biometricAvailable;
  const firstName = user.name.trim().split(/\s+/)[0] || 'Olá';
  const expectedPinLength = isValidPinLength(user.pinLength) ? user.pinLength : null;
  const dotCount = expectedPinLength ?? MAX_PIN_LENGTH;
  const minRequiredLength = expectedPinLength ?? MIN_PIN_LENGTH;

  useEffect(() => {
    let active = true;
    if (!hasBiometricConfigured(user)) {
      setBiometricAvailable(false);
      return () => {
        active = false;
      };
    }
    void isPlatformBiometricAvailable().then((available) => {
      if (active) setBiometricAvailable(available);
    });
    return () => {
      active = false;
    };
  }, [user]);

  const appendDigit = useCallback(
    (digit: string) => {
      if (isVerifying || confirmingReset) return;
      setError(null);
      setPin((prev) => (prev.length < dotCount ? `${prev}${digit}` : prev));
    },
    [isVerifying, confirmingReset, dotCount]
  );

  const handleBackspace = useCallback(() => {
    if (isVerifying || confirmingReset) return;
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  }, [isVerifying, confirmingReset]);

  const handleClear = useCallback(() => {
    if (isVerifying || confirmingReset) return;
    setError(null);
    setPin('');
  }, [isVerifying, confirmingReset]);

  const handleUnlock = useCallback(async () => {
    if (isVerifying || confirmingReset) return;
    if (expectedPinLength !== null ? pin.length !== expectedPinLength : !isValidPin(pin)) {
      setError(
        expectedPinLength !== null
          ? `Digite os ${expectedPinLength} dígitos do seu PIN.`
          : `Digite de ${MIN_PIN_LENGTH} a ${MAX_PIN_LENGTH} dígitos.`
      );
      return;
    }

    setIsVerifying(true);
    setError(null);
    try {
      const valid = await verifyPin(pin, pinHash, pinSalt);
      if (valid) {
        onUnlock(pin.length);
        return;
      }
      setPin('');
      setError('PIN incorreto. Tente novamente.');
    } catch {
      setPin('');
      setError('Não foi possível validar o PIN neste navegador.');
    } finally {
      setIsVerifying(false);
    }
  }, [pin, pinHash, pinSalt, isVerifying, confirmingReset, expectedPinLength, onUnlock]);

  const handleBiometricUnlock = useCallback(async () => {
    if (isVerifying || confirmingReset || !hasBiometricConfigured(user)) return;
    setIsVerifying(true);
    setVerifyingBiometric(true);
    setError(null);
    try {
      const result = await verifyBiometricCredential(user.biometricCredentialId);
      if (result.ok) {
        onUnlock();
        return;
      }
      setError(result.message);
    } finally {
      setIsVerifying(false);
      setVerifyingBiometric(false);
    }
  }, [user, isVerifying, confirmingReset, onUnlock]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (confirmingReset || isVerifying) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (/^\d$/.test(e.key)) {
        e.preventDefault();
        appendDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        void handleUnlock();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [appendDigit, handleBackspace, handleUnlock, confirmingReset, isVerifying]);

  return (
    <main
      aria-label="Tela de bloqueio por PIN"
      className="min-h-screen bg-surface text-on-surface flex items-center justify-center px-5 py-8"
    >
      <section className="w-full max-w-[380px] bg-surface-container-lowest rounded-[24px] p-6 sm:p-7 shadow-bolso flex flex-col items-center gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex items-center gap-2 text-primary">
            <span className="w-9 h-9 rounded-xl bg-primary text-on-primary inline-flex items-center justify-center shadow-sm">
              <Wallet className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="font-headline text-xl font-bold tracking-tight text-on-surface">
              Bolso
            </span>
          </div>

          <div className="w-12 h-12 rounded-full bg-surface-container-low text-primary inline-flex items-center justify-center mt-1">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>

          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-xl font-semibold text-on-surface">
              Olá, {firstName}
            </h1>
            <p className="text-xs text-on-surface-variant">
              {confirmingReset
                ? 'Confirme a restauração para remover o bloqueio'
                : expectedPinLength !== null
                ? `Digite seu PIN (${expectedPinLength} dígitos)`
                : `Digite seu PIN (${MIN_PIN_LENGTH} a ${MAX_PIN_LENGTH} dígitos)`}
            </p>
          </div>
        </div>

        {confirmingReset ? (
          <div className="w-full flex flex-col gap-4">
            <p className="text-sm text-on-surface-variant leading-relaxed text-center bg-surface-container-low rounded-2xl p-4">
              Restaurar o aplicativo apaga seus dados salvos localmente, remove o bloqueio por PIN
              e retorna aos dados iniciais de exemplo.
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onResetData}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-error text-on-error text-sm font-semibold hover:opacity-95 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Restaurar e desbloquear</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmingReset(false);
                  setError(null);
                }}
                className="w-full px-5 py-3 rounded-xl bg-surface-container-low text-on-surface text-sm font-semibold hover:bg-surface-container transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-col items-center gap-2 w-full">
              <div
                className="flex items-center justify-center gap-3 h-8"
                aria-label={`${pin.length} de ${dotCount} dígitos informados`}
              >
                {Array.from({ length: dotCount }, (_, idx) => {
                  const filled = idx < pin.length;
                  return (
                    <span
                      key={idx}
                      className={`w-3.5 h-3.5 rounded-full transition-all ${
                        filled
                          ? 'bg-primary scale-110'
                          : idx < minRequiredLength
                          ? 'border-2 border-outline-variant bg-transparent'
                          : 'bg-surface-container-highest'
                      }`}
                    />
                  );
                })}
              </div>

              <div className="min-h-[20px] flex items-center justify-center">
                {error && (
                  <p role="alert" aria-live="polite" className="text-xs font-medium text-error text-center">
                    {error}
                  </p>
                )}
              </div>
            </div>

            <div className="w-full grid grid-cols-3 gap-2.5">
              {KEYPAD_DIGITS.map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => appendDigit(digit)}
                  disabled={isVerifying}
                  className="h-14 rounded-2xl bg-surface-container-low text-on-surface font-headline text-2xl font-semibold tabular-nums hover:bg-surface-container active:scale-[0.97] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 cursor-pointer"
                >
                  {digit}
                </button>
              ))}

              <button
                type="button"
                onClick={handleClear}
                disabled={isVerifying || pin.length === 0}
                className="h-14 rounded-2xl bg-surface-container-low text-on-surface-variant text-xs font-semibold hover:bg-surface-container active:scale-[0.97] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40 cursor-pointer"
              >
                Limpar
              </button>

              <button
                type="button"
                onClick={() => appendDigit('0')}
                disabled={isVerifying}
                className="h-14 rounded-2xl bg-surface-container-low text-on-surface font-headline text-2xl font-semibold tabular-nums hover:bg-surface-container active:scale-[0.97] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 cursor-pointer"
              >
                0
              </button>

              <button
                type="button"
                onClick={handleBackspace}
                disabled={isVerifying || pin.length === 0}
                aria-label="Apagar último dígito"
                className="h-14 rounded-2xl bg-surface-container-low text-on-surface-variant inline-flex items-center justify-center hover:bg-surface-container active:scale-[0.97] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40 cursor-pointer"
              >
                <Delete className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="w-full flex flex-col gap-3">
              <button
                type="button"
                onClick={() => void handleUnlock()}
                disabled={isVerifying || pin.length < minRequiredLength}
                className="w-full px-5 py-3.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container active:scale-[0.99] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isVerifying && !verifyingBiometric ? 'Verificando...' : 'Desbloquear'}
              </button>

              {biometricReady && (
                <button
                  type="button"
                  onClick={() => void handleBiometricUnlock()}
                  disabled={isVerifying}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-surface-variant text-primary text-sm font-semibold hover:bg-primary/15 active:scale-[0.99] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 cursor-pointer"
                >
                  <Fingerprint className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {verifyingBiometric ? 'Aguardando biometria...' : 'Desbloquear com biometria'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setPin('');
                  setError(null);
                  setConfirmingReset(true);
                }}
                className="self-center text-xs font-semibold text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
              >
                Esqueci meu PIN
              </button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
