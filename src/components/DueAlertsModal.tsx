import { AlertTriangle, BellRing, CalendarClock, CheckCircle2, CreditCard, ReceiptText } from 'lucide-react';
import { Modal } from './Modal';
import {
  formatDueRelativeLabel,
  REMINDER_DAY_OPTIONS,
  type DueAlert,
} from '../utils/dueAlerts';
import { formatBRL, maskValue } from '../utils/format';

interface DueAlertsModalProps {
  open: boolean;
  alerts: DueAlert[];
  hideBalances: boolean;
  canOfferPush: boolean;
  onClose: () => void;
  onMarkBillPaid: (transactionId: string) => void;
  onOpenInvoice: (cardId: string, monthKey: string) => void;
  onEnablePush: () => void;
}

function DueAlertItem({
  alert,
  hideBalances,
  onMarkBillPaid,
  onOpenInvoice,
}: {
  alert: DueAlert;
  hideBalances: boolean;
  onMarkBillPaid: (transactionId: string) => void;
  onOpenInvoice: (cardId: string, monthKey: string) => void;
}) {
  const isOverdue = alert.status === 'overdue';
  const isDueToday = alert.status === 'due-today';
  const Icon = alert.kind === 'card-invoice' ? CreditCard : ReceiptText;

  return (
    <li className="p-3 rounded-2xl bg-surface-container-low flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={`w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 ${
            isOverdue
              ? 'bg-error-container text-on-error-container'
              : isDueToday
              ? 'bg-secondary-container/70 text-on-secondary-container'
              : 'bg-surface-variant text-primary'
          }`}
        >
          <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
        </span>
        <div className="flex flex-col min-w-0">
          <span className="text-sm font-semibold text-on-surface truncate">{alert.title}</span>
          <span
            className={`text-xs truncate ${
              isOverdue
                ? 'text-error font-medium'
                : isDueToday
                ? 'text-secondary font-medium'
                : 'text-on-surface-variant'
            }`}
          >
            {formatDueRelativeLabel(alert.daysUntil, alert.dueDate)}
          </span>
        </div>
      </div>

      <div className="flex flex-col items-end gap-1 shrink-0">
        <span className="text-sm font-semibold text-on-surface tabular-nums whitespace-nowrap">
          {maskValue(formatBRL(alert.amount), hideBalances, true)}
        </span>
        {alert.kind === 'card-invoice' && alert.cardId && alert.monthKey ? (
          <button
            type="button"
            onClick={() => onOpenInvoice(alert.cardId!, alert.monthKey!)}
            className="text-xs font-semibold text-primary hover:underline cursor-pointer"
          >
            Ver fatura
          </button>
        ) : (
          alert.transactionId && (
            <button
              type="button"
              onClick={() => onMarkBillPaid(alert.transactionId!)}
              className="text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              Marcar paga
            </button>
          )
        )}
      </div>
    </li>
  );
}

export function DueAlertsModal({
  open,
  alerts,
  hideBalances,
  canOfferPush,
  onClose,
  onMarkBillPaid,
  onOpenInvoice,
  onEnablePush,
}: DueAlertsModalProps) {
  const overdueAlerts = alerts.filter((a) => a.status === 'overdue');
  const upcomingAlerts = alerts.filter((a) => a.status !== 'overdue');
  const totalAmount = alerts.reduce((sum, a) => sum + a.amount, 0);

  return (
    <Modal open={open} title="Vencimentos e atrasos" onClose={onClose}>
      <div className="flex flex-col gap-4">
        {alerts.length === 0 ? (
          <div className="py-6 flex flex-col items-center gap-2 text-center">
            <span className="w-12 h-12 rounded-full bg-surface-variant text-primary inline-flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </span>
            <p className="text-sm font-semibold text-on-surface">Tudo em dia por aqui</p>
            <p className="text-xs text-on-surface-variant max-w-[260px]">
              Nenhuma fatura ou conta pendente vencida ou próxima do prazo configurado.
            </p>
          </div>
        ) : (
          <>
            <div className="p-3.5 rounded-2xl bg-surface-container-low flex items-center justify-between gap-3">
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-on-surface-variant">
                  Total pendente neste aviso
                </span>
                <span className="font-headline text-xl font-bold text-on-surface tabular-nums">
                  {maskValue(formatBRL(totalAmount), hideBalances)}
                </span>
              </div>
              <span className="text-xs font-semibold text-on-surface-variant">
                {alerts.length} {alerts.length === 1 ? 'item' : 'itens'}
              </span>
            </div>

            {overdueAlerts.length > 0 && (
              <section aria-label="Contas em atraso" className="flex flex-col gap-2">
                <div className="flex items-center gap-1.5 text-error">
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <h3 className="text-xs font-semibold">
                    Em atraso ({overdueAlerts.length})
                  </h3>
                </div>
                <ul className="flex flex-col gap-2">
                  {overdueAlerts.map((alert) => (
                    <DueAlertItem
                      key={alert.id}
                      alert={alert}
                      hideBalances={hideBalances}
                      onMarkBillPaid={onMarkBillPaid}
                      onOpenInvoice={onOpenInvoice}
                    />
                  ))}
                </ul>
              </section>
            )}

            {upcomingAlerts.length > 0 && (
              <section aria-label="Próximos vencimentos" className="flex flex-col gap-2">
                <div className="flex items-center gap-1.5 text-on-surface-variant">
                  <CalendarClock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <h3 className="text-xs font-semibold">
                    Vence hoje ou em breve ({upcomingAlerts.length})
                  </h3>
                </div>
                <ul className="flex flex-col gap-2">
                  {upcomingAlerts.map((alert) => (
                    <DueAlertItem
                      key={alert.id}
                      alert={alert}
                      hideBalances={hideBalances}
                      onMarkBillPaid={onMarkBillPaid}
                      onOpenInvoice={onOpenInvoice}
                    />
                  ))}
                </ul>
              </section>
            )}
          </>
        )}

        <div className="flex flex-col gap-2 pt-1">
          {canOfferPush && (
            <button
              type="button"
              onClick={onEnablePush}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-surface-variant text-primary text-sm font-semibold hover:bg-primary/15 transition-colors cursor-pointer"
            >
              <BellRing className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Ativar notificações no dispositivo</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full px-4 py-3 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer"
          >
            Entendi
          </button>
        </div>
      </div>
    </Modal>
  );
}

interface ReminderDaysModalProps {
  open: boolean;
  daysBefore: number;
  onClose: () => void;
  onSelect: (days: number) => void;
}

export function ReminderDaysModal({
  open,
  daysBefore,
  onClose,
  onSelect,
}: ReminderDaysModalProps) {
  return (
    <Modal open={open} title="Antecedência dos alertas" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <p className="text-sm text-on-surface-variant">
          Escolha com quantos dias de antecedência deseja ser avisado sobre vencimentos.
        </p>
        <div className="grid grid-cols-5 gap-2">
          {REMINDER_DAY_OPTIONS.map((days) => {
            const active = days === daysBefore;
            return (
              <button
                key={days}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  onSelect(days);
                  onClose();
                }}
                className={`py-3 rounded-xl text-sm font-semibold tabular-nums transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                {days}d
              </button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
