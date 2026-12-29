import { Modal } from './Modal';

interface ConfirmDialogModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  onClose: () => void;
  onConfirm: () => void;
}

export function ConfirmDialogModal({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancelar',
  tone = 'primary',
  onClose,
  onConfirm,
}: ConfirmDialogModalProps) {
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-on-surface-variant leading-relaxed">{description}</p>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onClose}
            className="py-3 rounded-xl bg-surface-container-low text-on-surface text-sm font-semibold hover:bg-surface-container transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`py-3 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              tone === 'danger'
                ? 'bg-error text-on-error hover:opacity-90'
                : 'bg-primary text-on-primary hover:bg-primary-container'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
