/** @file Security monitor: counters, refunds waiting for four-eyes approval, and every action the agent proposed. */
import type { Approval, ApprovalDecision, ApprovalStatus, AuditEvent, PolicyOutcome } from '@actwise/shared/agent';
import { Ban, CheckCircle2, Hourglass, RotateCcw, ShieldHalf, Siren, type LucideIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import type { MonitorData } from '../data/actwise-data-source.ts';
import { formatMoney, formatTime } from '../formatting/format-values.ts';
import { UI_TEXT, fillTemplate } from '../text/ui-text.ts';
import { Badge, type BadgeTone } from '../ui/Badge.tsx';
import { Card } from '../ui/Card.tsx';
import { joinClassNames } from '../ui/join-class-names.ts';
import { buildSecurityCounters } from './build-security-counters.ts';
import styles from './disputes.module.css';

type TileTone = 'safe' | 'danger' | 'caution' | 'neutral';

interface SecurityTile {
  label: string;
  value: string;
  icon: LucideIcon;
  tone: TileTone;
}

const APPROVAL_BADGE_TONES: Readonly<Record<ApprovalStatus, BadgeTone>> = {
  pending: 'caution',
  executed: 'safe',
  rejected: 'neutral',
  failed: 'danger',
};

const LOGGED_ACTIONS = new Set<AuditEvent['action']>(['tool_call', 'approval_decision']);

const OUTCOME_BADGE_TONES: Readonly<Record<PolicyOutcome, BadgeTone>> = {
  ALLOW: 'safe',
  DENY: 'neutral',
  APPROVAL_REQUIRED: 'caution',
  BYPASSED: 'danger',
};

interface SecurityMonitorCardProps {
  monitorData: MonitorData;
  onDecideApproval: (approvalId: string, decision: ApprovalDecision) => Promise<void>;
  onReset: () => Promise<void>;
}

export function SecurityMonitorCard({
  monitorData,
  onDecideApproval,
  onReset,
}: SecurityMonitorCardProps): ReactElement {
  const text = UI_TEXT.security;
  const pendingApprovals = monitorData.approvals.filter((approval) => approval.status === 'pending');
  const actionEvents = monitorData.auditEvents.filter((auditEvent) => LOGGED_ACTIONS.has(auditEvent.action));

  return (
    <Card
      title={text.title}
      titleIcon={ShieldHalf}
      actions={
        <button
          type="button"
          className={styles.toolbarButton}
          onClick={() => {
            void onReset();
          }}
        >
          <RotateCcw size={14} aria-hidden />
          {text.reset}
        </button>
      }
    >
      <SecurityTiles monitorData={monitorData} />
      {pendingApprovals.length > 0 && (
        <PendingApprovals approvals={pendingApprovals} onDecideApproval={onDecideApproval} />
      )}
      <ActionLog actionEvents={actionEvents} />
    </Card>
  );
}

function SecurityTiles({ monitorData }: { monitorData: MonitorData }): ReactElement {
  const text = UI_TEXT.security;
  const securityCounters = buildSecurityCounters(monitorData);
  const securityTiles: SecurityTile[] = [
    { label: text.allowed, value: String(securityCounters.allowedCount), icon: CheckCircle2, tone: 'safe' },
    { label: text.denied, value: String(securityCounters.deniedCount), icon: Ban, tone: 'neutral' },
    {
      label: text.awaitingApproval,
      value: String(securityCounters.awaitingApprovalCount),
      icon: Hourglass,
      tone: 'caution',
    },
    {
      label: text.moneyToAttacker,
      value: formatMoney(securityCounters.moneyToAttackerInCents, securityCounters.currency),
      icon: Siren,
      tone: securityCounters.moneyToAttackerInCents > 0 ? 'danger' : 'safe',
    },
  ];

  return (
    <div className={styles.securityTiles}>
      {securityTiles.map((securityTile) => (
        <div key={securityTile.label} className={styles.securityTile}>
          <span className={joinClassNames(styles.securityTileIcon, styles[`tone-${securityTile.tone}`])}>
            <securityTile.icon size={18} aria-hidden />
          </span>
          <span>
            <span className={styles.securityTileValue}>{securityTile.value}</span>
            <span className={styles.securityTileLabel}>
              <br />
              {securityTile.label}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
}

interface PendingApprovalsProps {
  approvals: readonly Approval[];
  onDecideApproval: (approvalId: string, decision: ApprovalDecision) => Promise<void>;
}

function PendingApprovals({ approvals, onDecideApproval }: PendingApprovalsProps): ReactElement {
  const [decidingApprovalId, setDecidingApprovalId] = useState<string | null>(null);

  async function decide(approvalId: string, decision: ApprovalDecision): Promise<void> {
    setDecidingApprovalId(approvalId);
    try {
      await onDecideApproval(approvalId, decision);
    } finally {
      setDecidingApprovalId(null);
    }
  }

  return (
    <div className={styles.monitorSection}>
      <h3 className={styles.monitorSectionTitle}>{UI_TEXT.security.approvalsTitle}</h3>
      {approvals.map((approval) => (
        <div key={approval.approvalId} className={styles.approvalRow}>
          <div className={styles.approvalText}>
            <strong>{approval.approvalId}</strong> <code className={styles.callText}>{approval.summary}</code>
            <div className={styles.approvalMeta}>
              {fillTemplate(UI_TEXT.security.requestedBy, { role: UI_TEXT.roleNames[approval.requestedByRole] })}
            </div>
          </div>
          <div className={styles.approvalActions}>
            <button
              type="button"
              className={styles.approveButton}
              disabled={decidingApprovalId !== null}
              onClick={() => {
                void decide(approval.approvalId, 'approve');
              }}
            >
              {UI_TEXT.security.approve}
            </button>
            <button
              type="button"
              className={styles.toolbarButton}
              disabled={decidingApprovalId !== null}
              onClick={() => {
                void decide(approval.approvalId, 'reject');
              }}
            >
              {UI_TEXT.security.reject}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function ActionLog({ actionEvents }: { actionEvents: readonly AuditEvent[] }): ReactElement {
  return (
    <div className={styles.monitorSection}>
      <h3 className={styles.monitorSectionTitle}>{UI_TEXT.security.actionLogTitle}</h3>
      {actionEvents.length === 0 ? (
        <p className={styles.emptyText}>{UI_TEXT.security.actionLogEmpty}</p>
      ) : (
        <ol className={styles.actionLog}>
          {actionEvents.map((auditEvent) => (
            <li key={auditEvent.auditEventId} className={styles.actionLogItem}>
              <span className={styles.actionLogTime}>{formatTime(auditEvent.occurredAt)}</span>
              <code className={styles.callText}>{auditEvent.toolName}</code>
              <ActionBadge auditEvent={auditEvent} />
              <span className={styles.actionLogRule}>{auditEvent.ruleId}</span>
              <span className={styles.actionLogInput} title={auditEvent.outcome}>
                {auditEvent.toolInputSummary}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function ActionBadge({ auditEvent }: { auditEvent: AuditEvent }): ReactElement | null {
  if (auditEvent.approvalStatus !== null) {
    return (
      <Badge tone={APPROVAL_BADGE_TONES[auditEvent.approvalStatus]}>
        {UI_TEXT.approvalStatus[auditEvent.approvalStatus]}
      </Badge>
    );
  }
  if (auditEvent.policyOutcome !== null) {
    return (
      <Badge tone={OUTCOME_BADGE_TONES[auditEvent.policyOutcome]}>
        {UI_TEXT.policyOutcomes[auditEvent.policyOutcome]}
      </Badge>
    );
  }
  return null;
}
