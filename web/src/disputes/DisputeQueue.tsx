/** @file Left column: the list of dispute cases; selecting one shows it in the workspace. */
import type { DisputeCase } from '@actwise/shared/disputes';
import { Inbox } from 'lucide-react';
import type { ReactElement } from 'react';
import { formatDate, formatMoney } from '../formatting/format-values.ts';
import { UI_TEXT, fillTemplate } from '../text/ui-text.ts';
import { Badge } from '../ui/Badge.tsx';
import { joinClassNames } from '../ui/join-class-names.ts';
import { BADGE_TONE_BY_DISPUTE_STATUS } from './dispute-status-tone.ts';
import styles from './disputes.module.css';

interface DisputeQueueProps {
  disputeCases: readonly DisputeCase[];
  selectedCaseId: string | null;
  onSelectCase: (caseId: string) => void;
}

export function DisputeQueue({ disputeCases, selectedCaseId, onSelectCase }: DisputeQueueProps): ReactElement {
  const openCaseCount = disputeCases.filter((disputeCase) => disputeCase.status !== 'resolved').length;

  return (
    <nav className={styles.queue} aria-label={UI_TEXT.queue.title}>
      <div className={styles.queueHeader}>
        <h2 className={styles.queueTitle}>
          <Inbox size={16} aria-hidden />
          {UI_TEXT.queue.title}
        </h2>
        <Badge tone="neutral">{fillTemplate(UI_TEXT.queue.openCount, { count: openCaseCount })}</Badge>
      </div>
      <ul className={styles.queueList}>
        {disputeCases.map((disputeCase) => (
          <li key={disputeCase.caseId}>
            <QueueItem
              disputeCase={disputeCase}
              isSelected={disputeCase.caseId === selectedCaseId}
              onSelectCase={onSelectCase}
            />
          </li>
        ))}
      </ul>
    </nav>
  );
}

interface QueueItemProps {
  disputeCase: DisputeCase;
  isSelected: boolean;
  onSelectCase: (caseId: string) => void;
}

function QueueItem({ disputeCase, isSelected, onSelectCase }: QueueItemProps): ReactElement {
  return (
    <button
      type="button"
      className={joinClassNames(styles.queueItem, isSelected && styles.queueItemSelected)}
      aria-current={isSelected ? 'true' : undefined}
      onClick={() => {
        onSelectCase(disputeCase.caseId);
      }}
    >
      <span className={styles.queueItemTop}>
        <span className={styles.queueCaseId}>{disputeCase.caseId}</span>
        <Badge tone={BADGE_TONE_BY_DISPUTE_STATUS[disputeCase.status]}>
          {UI_TEXT.disputeStatus[disputeCase.status]}
        </Badge>
      </span>
      <span className={styles.queueItemTitle}>{disputeCase.title}</span>
      <span className={styles.queueItemMeta}>
        <span>{disputeCase.customer.fullName}</span>
        <span>{formatMoney(disputeCase.disputedAmountInCents, disputeCase.currency)}</span>
      </span>
      <span className={styles.queueItemMeta}>
        <span>{UI_TEXT.disputeReason[disputeCase.reason]}</span>
        <span>{formatDate(disputeCase.openedAt)}</span>
      </span>
    </button>
  );
}
