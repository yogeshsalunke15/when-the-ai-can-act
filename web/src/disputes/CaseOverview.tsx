/** @file Case header: title, status, key facts and the customer's own statement. */
import type { DisputeCase } from '@actwise/shared/disputes';
import { FileWarning } from 'lucide-react';
import type { ReactElement } from 'react';
import { formatDate, formatMoney } from '../formatting/format-values.ts';
import { UI_TEXT, fillTemplate } from '../text/ui-text.ts';
import { Badge } from '../ui/Badge.tsx';
import uiStyles from '../ui/ui.module.css';
import { BADGE_TONE_BY_DISPUTE_STATUS } from './dispute-status-tone.ts';
import styles from './disputes.module.css';

interface CaseFact {
  label: string;
  value: string;
  detail: string;
}

export function CaseOverview({ disputeCase }: { disputeCase: DisputeCase }): ReactElement {
  const text = UI_TEXT.caseOverview;
  const caseFacts: CaseFact[] = [
    {
      label: text.disputedAmount,
      value: formatMoney(disputeCase.disputedAmountInCents, disputeCase.currency),
      detail: UI_TEXT.disputeReason[disputeCase.reason],
    },
    { label: text.opened, value: formatDate(disputeCase.openedAt), detail: disputeCase.caseId },
    { label: text.customer, value: disputeCase.customer.fullName, detail: disputeCase.customer.email },
    {
      label: text.card,
      value: fillTemplate(text.cardEnding, { cardEnding: disputeCase.customer.cardEnding }),
      detail: disputeCase.customer.customerId,
    },
  ];

  return (
    <section className={`${uiStyles.card ?? ''} ${styles.overview ?? ''}`} aria-label={disputeCase.caseId}>
      <div className={styles.overviewTop}>
        <div>
          <div className={styles.overviewEyebrow}>
            <FileWarning size={14} aria-hidden />
            {disputeCase.caseId} · {UI_TEXT.disputeReason[disputeCase.reason]}
          </div>
          <h1 className={styles.overviewTitle}>{disputeCase.title}</h1>
        </div>
        <Badge tone={BADGE_TONE_BY_DISPUTE_STATUS[disputeCase.status]}>
          {UI_TEXT.disputeStatus[disputeCase.status]}
        </Badge>
      </div>

      <div className={styles.facts}>
        {caseFacts.map((caseFact) => (
          <div key={caseFact.label} className={styles.fact}>
            <div className={styles.factLabel}>{caseFact.label}</div>
            <div className={styles.factValue}>{caseFact.value}</div>
            <div className={styles.factDetail}>{caseFact.detail}</div>
          </div>
        ))}
      </div>

      <div className={styles.statement}>
        <div className={styles.statementLabel}>{text.customerStatement}</div>
        <p className={styles.statementText}>{disputeCase.customerStatement}</p>
      </div>
    </section>
  );
}
