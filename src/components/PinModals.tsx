import { FormEvent, useState } from 'react';
import { FIELD_INPUT_MONO_CLASS } from './FormPrimitives';
import { Modal } from './Modal';
import {
  MAX_PIN_LENGTH,
  MIN_PIN_LENGTH,
  createPinCredentials,
  isValidPin,
  sanitizePinInput,
  verifyPin,
} from '../utils/pin';

export type PinModalMode = 'setup' | 'change' | 'disable' | null;

interface PinActionModalProps {
  mode: PinModalMode;
  currentHash?: string;
  currentSalt?: string;
  onClose: () => void;
  onSavePin: (credentials: { pinHash: string; pinSalt: string; pinLength: number }) => void;
  onDisablePin: () => void;
}

const MODAL_TITLES: Record<Exclude<PinModalMode, null>, string> = {
  setup: 'Ativar bloqueio por PIN',
  change: 'Alterar PIN',
  disable: 'Desativar bloqueio por PIN',
};

const SUBMIT_LABELS: Record<Exclude<PinModalMode, null>, string> = {
  setup: 'Ativar PIN',
  change: 'Salvar novo PIN',
  disable: 'Desativar bloqueio',
};

export function PinActionModal({
  mode,
  currentHash,
  currentSalt,
  onClose,
  onSavePin,
  onDisablePin,
}: PinActionModalProps) {
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!mode) return null;

  const requiresCurrentPin = mode === 'change' || mode === 'disable';
  const requiresNewPin = mode === 'setup' || mode === 'change';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);

    if (requiresCurrentPin) {
      if (!isValidPin(currentPin)) {
        setError(`Informe o PIN atual (${MIN_PIN_LENGTH} a ${MAX_PIN_LENGTH} dígitos).`);
        return;
      }
      if (!currentHash || !currentSalt) {
        setError('Não foi possível validar o PIN atual.');
        return;
      }
    }

    if (requiresNewPin) {
      if (!isValidPin(newPin)) {
        setError(`O PIN deve ter de ${MIN_PIN_LENGTH} a ${MAX_PIN_LENGTH} dígitos numéricos.`);
        return;
      }
      if (newPin !== confirmPin) {
        setError('A confirmação do PIN não coincide.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      if (requiresCurrentPin && currentHash && currentSalt) {
        const matches = await verifyPin(currentPin, currentHash, currentSalt);
        if (!matches) {
          setError('PIN atual incorreto.');
          return;
        }
      }

      if (mode === 'disable') {
        onDisablePin();
        onClose();
        return;
      }

      const credentials = await createPinCredentials(newPin);
      onSavePin(credentials);
      onClose();
    } catch {
      setError('Não foi possível configurar o PIN neste navegador.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal open title={MODAL_TITLES[mode]} onClose={onClose}>
      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
        <p className="text-sm text-on-surface-variant">
          {mode === 'setup' &&
            `Escolha um PIN de ${MIN_PIN_LENGTH} a ${MAX_PIN_LENGTH} dígitos para proteger seus dados ao abrir ou retornar ao app.`}
          {mode === 'change' &&
            'Informe seu PIN atual e defina um novo código numérico para este navegador.'}
          {mode === 'disable' &&
            'Confirme seu PIN atual para remover a exigência de bloqueio ao abrir o app.'}
        </p>

        {requiresCurrentPin && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="pin-current" className="text-xs font-semibold text-on-surface-variant">
              PIN atual
            </label>
            <input
              id="pin-current"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={MAX_PIN_LENGTH}
              value={currentPin}
              onChange={(e) => {
                setCurrentPin(sanitizePinInput(e.target.value));
                setError(null);
              }}
              placeholder="••••"
              className={FIELD_INPUT_MONO_CLASS}
            />
          </div>
        )}

        {requiresNewPin && (
          <>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="pin-new" className="text-xs font-semibold text-on-surface-variant">
                {mode === 'change' ? 'Novo PIN' : `Novo PIN (${MIN_PIN_LENGTH} a ${MAX_PIN_LENGTH} dígitos)`}
              </label>
              <input
                id="pin-new"
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                maxLength={MAX_PIN_LENGTH}
                value={newPin}
                onChange={(e) => {
                  setNewPin(sanitizePinInput(e.target.value));
                  setError(null);
                }}
                placeholder="••••"
                className={FIELD_INPUT_MONO_CLASS}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="pin-confirm" className="text-xs font-semibold text-on-surface-variant">
                Confirmar {mode === 'change' ? 'novo PIN' : 'PIN'}
              </label>
              <input
                id="pin-confirm"
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                maxLength={MAX_PIN_LENGTH}
                value={confirmPin}
                onChange={(e) => {
                  setConfirmPin(sanitizePinInput(e.target.value));
                  setError(null);
                }}
                placeholder="••••"
                className={FIELD_INPUT_MONO_CLASS}
              />
            </div>
          </>
        )}

        {error && (
          <p role="alert" aria-live="polite" className="text-xs font-medium text-error">
            {error}
          </p>
        )}

        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="flex-1 px-4 py-3 rounded-xl bg-surface-container-low text-on-surface text-sm font-semibold hover:bg-surface-container transition-colors disabled:opacity-50 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className={`flex-1 px-4 py-3 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer ${
              mode === 'disable'
                ? 'bg-error text-on-error hover:opacity-95'
                : 'bg-primary text-on-primary hover:bg-primary-container'
            }`}
          >
            {isSubmitting ? 'Salvando...' : SUBMIT_LABELS[mode]}
          </button>
        </div>
      </form>
    </Modal>
  );
}
