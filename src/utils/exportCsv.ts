import type { Transaction } from '../types/bolso';

export function exportTransactionsCSV(
  transactions: Transaction[],
  getCategoryName: (id: string) => string
): void {
  if (transactions.length === 0) return;
  const header = ['Data', 'Hora', 'Tipo', 'Descrição', 'Categoria', 'Meio', 'Valor (BRL)'];
  const rows = transactions.map((tx) => {
    const tipoLabel = tx.isInvoicePayment ? 'pagamento_fatura' : tx.type;
    const categoryLabel =
      tx.type === 'transferencia' ? 'Transferência' : getCategoryName(tx.categoryId);
    const amountLabel = tx.type === 'despesa' ? `-${tx.amount.toFixed(2)}` : tx.amount.toFixed(2);
    return [
      tx.date,
      tx.time,
      tipoLabel,
      `"${tx.description.replace(/"/g, '""')}"`,
      `"${categoryLabel.replace(/"/g, '""')}"`,
      `"${tx.paymentMethodLabel.replace(/"/g, '""')}"`,
      amountLabel,
    ];
  });
  const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'bolso-extrato.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
