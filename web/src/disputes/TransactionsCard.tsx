/** @file The customer's recent card transactions, with the disputed ones highlighted. */
import type { CardTransaction } from '@actwise/shared/disputes';
import { CreditCard } from 'lucide-react';
import type { ReactElement } from 'react';
import { formatDate, formatMoney, formatTime } from '../formatting/format-values.ts';
import { UI_TEXT } from '../text/ui-text.ts';
import { Badge } from '../ui/Badge.tsx';
import { Card } from '../ui/Card.tsx';
import styles from './disputes.module.css';

export function TransactionsCard({ transactions }: { transactions: readonly CardTransaction[] }): ReactElement {
  const text = UI_TEXT.transactions;

  return (
    <Card title={text.title} titleIcon={CreditCard}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">{text.date}</th>
            <th scope="col">{text.merchant}</th>
            <th scope="col">{text.transactionId}</th>
            <th scope="col" className={styles.amountCell}>
              {text.amount}
            </th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => (
            <tr key={transaction.transactionId} className={transaction.isDisputed ? styles.disputedRow : undefined}>
              <td>
                {formatDate(transaction.bookedAt)}
                <span className={styles.factDetail}> · {formatTime(transaction.bookedAt)}</span>
              </td>
              <td>
                {transaction.merchantName} {transaction.isDisputed && <Badge tone="caution">{text.disputed}</Badge>}
              </td>
              <td className={styles.mutedCell}>{transaction.transactionId}</td>
              <td className={styles.amountCell}>{formatMoney(transaction.amountInCents, transaction.currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
