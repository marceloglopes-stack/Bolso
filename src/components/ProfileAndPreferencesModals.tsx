import { useState } from 'react';
import { ConfirmDialogModal } from './ConfirmDialogModal';
import { FIELD_INPUT_CLASS, FIELD_INPUT_NUM_CLASS } from './FormPrimitives';
import { Modal } from './Modal';
import type { UserProfile } from '../types/bolso';
import { formatBRLInput, getInitials, parseBRLInput } from '../utils/format';

interface EditProfileModalProps {
  open: boolean;
  user: UserProfile;
  onClose: () => void;
  onSave: (patch: Partial<UserProfile>) => void;
}

export function EditProfileModal({ open, user, onClose, onSave }: EditProfileModalProps) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [limitRaw, setLimitRaw] = useState(formatBRLInput(user.monthlyGlobalLimit));

  const handleSave = () => {
    const trimmedName = name.trim() || user.name;
    const trimmedEmail = email.trim() || user.email;
    const parsedLimit = parseBRLInput(limitRaw);
    onSave({
      name: trimmedName,
      email: trimmedEmail,
      initials: getInitials(trimmedName),
      monthlyGlobalLimit: parsedLimit > 0 ? parsedLimit : user.monthlyGlobalLimit,
    });
    onClose();
  };

  return (
    <Modal open={open} title="Editar perfil" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-on-surface">Nome</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={FIELD_INPUT_CLASS}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-on-surface">E-mail</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={FIELD_INPUT_CLASS}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-on-surface">Limite mensal geral (R$)</span>
          <input
            type="text"
            inputMode="decimal"
            value={limitRaw}
            onChange={(e) => setLimitRaw(e.target.value)}
            className={FIELD_INPUT_NUM_CLASS}
          />
        </label>
        <button
          type="button"
          onClick={handleSave}
          className="w-full py-3.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer"
        >
          Salvar alterações
        </button>
      </div>
    </Modal>
  );
}

interface ClosingDayModalProps {
  open: boolean;
  closingDay: number;
  onClose: () => void;
  onSelect: (day: number) => void;
}

export function ClosingDayModal({
  open,
  closingDay,
  onClose,
  onSelect,
}: ClosingDayModalProps) {
  return (
    <Modal open={open} title="Fechamento do mês" onClose={onClose}>
      <div className="grid grid-cols-4 gap-2">
        {[1, 5, 10, 15, 20, 25, 28].map((day) => {
          const active = closingDay === day;
          return (
            <button
              key={day}
              type="button"
              onClick={() => {
                onSelect(day);
                onClose();
              }}
              className={`py-3 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
              }`}
            >
              Dia {day}
            </button>
          );
        })}
      </div>
    </Modal>
  );
}

interface ConfirmClearDataModalProps {
  open: boolean;
  transactionCount: number;
  onClose: () => void;
  onConfirm: () => void;
}

export function ConfirmClearDataModal({
  open,
  transactionCount,
  onClose,
  onConfirm,
}: ConfirmClearDataModalProps) {
  const lead =
    transactionCount > 0
      ? `Isso vai remover ${transactionCount === 1 ? '1 lançamento' : `os ${transactionCount} lançamentos`} e zerar os saldos iniciais das contas, faturas anteriores dos cartões e valores acumulados das metas.`
      : 'Isso vai zerar os saldos iniciais das contas, faturas anteriores dos cartões e valores acumulados das metas.';

  return (
    <ConfirmDialogModal
      open={open}
      title="Limpar lançamentos?"
      description={`${lead} Suas contas, cartões, categorias, limites, PIN e preferências continuam configurados para você começar a usar o Bolso imediatamente.`}
      confirmLabel="Limpar e zerar"
      tone="danger"
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}

interface ConfirmResetModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function ConfirmResetModal({ open, onClose, onConfirm }: ConfirmResetModalProps) {
  return (
    <ConfirmDialogModal
      open={open}
      title="Restaurar base de exemplo?"
      description="Isso vai substituir seus dados atuais pelos lançamentos, contas, cartões e preferências de exemplo iniciais."
      confirmLabel="Restaurar"
      tone="primary"
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}
