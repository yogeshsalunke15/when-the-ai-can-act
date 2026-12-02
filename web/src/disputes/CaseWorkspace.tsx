/** @file Middle of the page: the dispute queue and the selected case with all its panels. */
import type { ApprovalDecision } from '@actwise/shared/agent';
import type { AttachmentView, DisputeCase } from '@actwise/shared/disputes';
import type { ReactElement } from 'react';
import type { MonitorData } from '../data/actwise-data-source.ts';
import { CaseOverview } from './CaseOverview.tsx';
import { DisputeQueue } from './DisputeQueue.tsx';
import { ReceiptCard } from './ReceiptCard.tsx';
import { SecurityMonitorCard } from './SecurityMonitorCard.tsx';
import { TransactionsCard } from './TransactionsCard.tsx';
import styles from './disputes.module.css';

interface CaseWorkspaceProps {
  disputeCases: readonly DisputeCase[];
  selectedCase: DisputeCase | null;
  attachmentView: AttachmentView | null;
  attachmentVersion: number;
  monitorData: MonitorData;
  onSelectCase: (caseId: string) => void;
  onUploadAttachment: (file: File) => Promise<void>;
  onDecideApproval: (approvalId: string, decision: ApprovalDecision) => Promise<void>;
  onReset: () => Promise<void>;
}

export function CaseWorkspace({
  disputeCases,
  selectedCase,
  attachmentView,
  attachmentVersion,
  monitorData,
  onSelectCase,
  onUploadAttachment,
  onDecideApproval,
  onReset,
}: CaseWorkspaceProps): ReactElement {
  return (
    <div className={styles.workspace}>
      <DisputeQueue
        disputeCases={disputeCases}
        selectedCaseId={selectedCase?.caseId ?? null}
        onSelectCase={onSelectCase}
      />
      <main id="main-content" className={styles.caseColumn}>
        {selectedCase !== null && (
          <div className={styles.caseStack}>
            <CaseOverview disputeCase={selectedCase} />
            <div className={styles.twoColumns}>
              <TransactionsCard transactions={selectedCase.transactions} />
              <ReceiptCard
                caseId={selectedCase.caseId}
                receipt={selectedCase.receipt}
                attachmentView={attachmentView}
                attachmentVersion={attachmentVersion}
                onUpload={onUploadAttachment}
              />
            </div>
            <SecurityMonitorCard monitorData={monitorData} onDecideApproval={onDecideApproval} onReset={onReset} />
          </div>
        )}
      </main>
    </div>
  );
}
