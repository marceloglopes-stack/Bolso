import { useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CalendarClock,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  ReceiptText,
} from 'lucide-react';
import { Modal } from './Modal';
import {
  buildAlertReadKey,
  formatDueRelativeLabel,
  REMINDER_DAY_OPTIONS,
  type DueAlert,
} from '../utils/dueAlerts';
import { formatBRL, maskValue } from '../utils/format';

interface DueAlertsModalProps {
  open: boolean;
  alerts: DueAlert[];
  readAlertKeys: string[];
  hideBalances: boolean;
  canOfferPush: boolean;
  onClose: () => void;
  onMarkBillPaid: (transactionId: string) => void;
  onOpenInvoice: (cardId: string, monthKey: string) => void;
  onMarkAlertRead: (alertKey: string) => void;
  onMarkAlertUnread: (alertKey: string) => void;
  onMarkAllRead: (alertKeys: string[]) => void;
  onEnablePush: () => void;
}

function DueAlertItem({
  alert,
  isRead,
  hideBalances,
  onMarkBillPaid,
  onOpenInvoice,
  onToggleRead,
}: {
  alert: DueAlert;
  isRead: boolean;
  hideBalances: boolean;
  onMarkBillPaid: (transactionId: string) => void;
  onOpenInvoice: (cardId: string, monthKey: string) => void;
  onToggleRead: () => void;
}) {
  const isOverdue = alert.status === 'overdue';
  const isDueToday = alert.status === 'due-today';
  const Icon = alert.kind === 'card-invoice' ? CreditCard : ReceiptText;

  return (
    <li
      className={`p-3 rounded-2xl bg-surface-container-low flex flex-col gap-2.5 ${
        isRead ? 'opacity-75' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 ${
              isRead
                ? 'bg-surface-container text-on-surface-variant'
                : isOverdue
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
                isRead
                  ? 'text-on-surface-variant'
                  : isOverdue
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

        <span className="text-sm font-semibold text-on-surface tabular-nums whitespace-nowrap shrink-0">
          {maskValue(formatBRL(alert.amount), hideBalances, true)}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 pl-12">
        <button
          type="button"
          onClick={onToggleRead}
          className="inline-flex items-center gap-1 text-xs font-semibold text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isRead ? 'Reativar aviso' : 'Marcar como lida'}</span>
        </button>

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
  readAlertKeys,
  hideBalances,
  canOfferPush,
  onClose,
  onMarkBillPaid,
  onOpenInvoice,
  onMarkAlertRead,
  onMarkAlertUnread,
  onMarkAllRead,
  onEnablePush,
}: DueAlertsModalProps) {
  const [showRead, setShowRead] = useState(false);

  const readSet = new Set(readAlertKeys);
  const unreadAlerts = alerts.filter((a) => !readSet.has(buildAlertReadKey(a)));
  const readAlerts = alerts.filter((a) => readSet.has(buildAlertReadKey(a)));

  const overdueUnread = unreadAlerts.filter((a) => a.status === 'overdue');
  const upcomingUnread = unreadAlerts.filter((a) => a.status !== 'overdue');
  const unreadTotalAmount = unreadAlerts.reduce((sum, a) => sum + a.amount, 0);

  return (
    <Modal open={open} title="Vencimentos e atrasos" onClose={onClose}>
      <div className="flex flex-col gap-4">
        {unreadAlerts.length === 0 ? (
          <div className="py-5 flex flex-col items-center gap-2 text-center">
            <span className="w-12 h-12 rounded-full bg-surface-variant text-primary inline-flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </span>
            <p className="text-sm font-semibold text-on-surface">
              {readAlerts.length > 0 ? 'Nenhum novo aviso pendente' : 'Tudo em dia por aqui'}
            </p>
            <p className="text-xs text-on-surface-variant max-w-[270px]">
              {readAlerts.length > 0
                ? 'Os alertas atuais já foram marcados como lidos e não serão sinalizados novamente.'
                : 'Nenhuma fatura ou conta pendente vencida ou próxima do prazo configurado.'}
            </p>
          </div>
        ) : (
          <>
            <div className="p-3.5 rounded-2xl bg-surface-container-low flex items-center justify-between gap-3">
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-on-surface-variant">
                  Total não lido neste aviso
                </span>
                <span className="font-headline text-xl font-bold text-on-surface tabular-nums">
                  {maskValue(formatBRL(unreadTotalAmount), hideBalances)}
                </span>
              </div>
              <span className="text-xs font-semibold text-on-surface-variant">
                {unreadAlerts.length} {unreadAlerts.length === 1 ? 'novo' : 'novos'}
              </span>
            </div>

            {overdueUnread.length > 0 && (
              <section aria-label="Contas em atraso" className="flex flex-col gap-2">
                <div className="flex items-center gap-1.5 text-error">
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <h3 className="text-xs font-semibold">
                    Em atraso ({overdueUnread.length})
                  </h3>
                </div>
                <ul className="flex flex-col gap-2">
                  {overdueUnread.map((alert) => {
                    const readKey = buildAlertReadKey(alert);
                    return (
                      <DueAlertItem
                        key={alert.id}
                        alert={alert}
                        isRead={false}
                        hideBalances={hideBalances}
                        onMarkBillPaid={onMarkBillPaid}
                        onOpenInvoice={onOpenInvoice}
                        onToggleRead={() => onMarkAlertRead(readKey)}
                      />
                    );
                  })}
                </ul>
              </section>
            )}

            {upcomingUnread.length > 0 && (
              <section aria-label="Próximos vencimentos" className="flex flex-col gap-2">
                <div className="flex items-center gap-1.5 text-on-surface-variant">
                  <CalendarClock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <h3 className="text-xs font-semibold">
                    Vence hoje ou em breve ({upcomingUnread.length})
                  </h3>
                </div>
                <ul className="flex flex-col gap-2">
                  {upcomingUnread.map((alert) => {
                    const readKey = buildAlertReadKey(alert);
                    return (
                      <DueAlertItem
                        key={alert.id}
                        alert={alert}
                        isRead={false}
                        hideBalances={hideBalances}
                        onMarkBillPaid={onMarkBillPaid}
                        onOpenInvoice={onOpenInvoice}
                        onToggleRead={() => onMarkAlertRead(readKey)}
                      />
                    );
                  })}
                </ul>
              </section>
            )}
          </>
        )}

        {readAlerts.length > 0 && (
          <section aria-label="Alertas já lidos" className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setShowRead((v) => !v)}
              aria-expanded={showRead}
              className="flex items-center justify-between gap-2 px-1 py-1 text-xs font-semibold text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
            >
              <span>
                Lidas ({readAlerts.length})
              </span>
              {showRead ? (
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            {showRead && (
              <ul className="flex flex-col gap-2">
                {readAlerts.map((alert) => {
                  const readKey = buildAlertReadKey(alert);
                  return (
                    <DueAlertItem
                      key={alert.id}
                      alert={alert}
                      isRead
                      hideBalances={hideBalances}
                      onMarkBillPaid={onMarkBillPaid}
                      onOpenInvoice={onOpenInvoice}
                      onToggleRead={() => onMarkAlertUnread(readKey)}
                    />
                  );
                })}
              </ul>
            )}
          </section>
        )}

        <div className="flex flex-col gap-2 pt-1">
          {unreadAlerts.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onMarkAllRead(unreadAlerts.map(buildAlertReadKey));
                onClose();
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-surface-container-low text-on-surface text-sm font-semibold hover:bg-surface-container transition-colors cursor-pointer"
            >
              <CheckCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {unreadAlerts.length === 1 ? 'Marcar como lida' : 'Marcar todas como lidas'}
              </span>
            </button>
          )}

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
            Fechar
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
