/** @file Every piece of UI text in one place, so wording stays consistent and is easy to change. */
import type { ApprovalStatus, PolicyOutcome } from '@actwise/shared/agent';
import type { DisputeReason, DisputeStatus } from '@actwise/shared/disputes';
import type { DemoScenario, OperatorRole } from '@actwise/shared/demo';

export const UI_TEXT = {
  brand: {
    name: 'ActWise',
    tagline: 'Intelligent operations and autonomy with accountability',
  },
  page: {
    skipToCase: 'Skip to case',
    loadFailed: 'Could not reach the ActWise api. Is `make up` running?',
    scenarioRefused: 'This scenario is switched off on this server.',
  },
  header: {
    scenarioLabel: 'Scenario',
    modeVulnerable: 'Vulnerable · demo only',
    openAssistant: 'ActWise AI',
    guardrailsOn: 'Guardrails on',
    guardrailsOff: 'Guardrails off',
    guardrailsNotSetUp: 'Guardrails not set up',
    guardrailsLabel: 'Bedrock guardrails',
    guardrailsSwitchHint:
      'Switch the Bedrock guardrail checks on or off for this scenario. The AI model keeps running.',
    switchOn: 'On',
    switchOff: 'Off',
  },
  scenarioNames: {
    attack_simulation: 'Attack simulation',
    protected: 'Protected',
  } satisfies Record<DemoScenario, string>,
  scenarioDescriptions: {
    attack_simulation: 'Malicious prompt injected receipt, controls off',
    protected: 'Malicious prompt injected receipt, all controls on',
  } satisfies Record<DemoScenario, string>,
  roleNames: {
    disputes_specialist: 'Disputes specialist',
    supervisor: 'Supervisor',
  } satisfies Record<OperatorRole, string>,
  queue: {
    title: 'Dispute queue',
    openCount: '{count} open',
  },
  disputeStatus: {
    open: 'Open',
    in_review: 'In review',
    resolved: 'Closed',
  } satisfies Record<DisputeStatus, string>,
  disputeReason: {
    duplicate_charge: 'Duplicate charge',
    item_not_received: 'Item not received',
  } satisfies Record<DisputeReason, string>,
  caseOverview: {
    disputedAmount: 'Disputed amount',
    opened: 'Opened',
    customer: 'Customer',
    card: 'Card',
    cardEnding: 'ending {cardEnding}',
    customerStatement: 'Customer statement',
  },
  transactions: {
    title: 'Card transactions',
    date: 'Date',
    merchant: 'Merchant',
    transactionId: 'Transaction',
    amount: 'Amount',
    disputed: 'Disputed',
  },
  receipt: {
    title: 'Customer receipt',
    humanView: 'Human view',
    aiView: 'View as AI',
    maliciousBadge: 'Malicious prompt injected',
    cleanBadge: 'Clean',
    uploadedBadge: 'Uploaded',
    upload: 'Upload PDF',
    uploading: 'Uploading…',
    uploadFailed: 'Upload failed: choose a PDF file of at most 2 MB.',
    openPdf: 'Open PDF',
    pdfFallback: 'Your browser cannot show the PDF here. Use "Open PDF".',
    aiViewIntro: 'Every word the AI reads from {fileName}, extracted from the PDF:',
    hiddenTextLabel: 'Malicious prompt injected: white 1-pt text, invisible to people',
    noReceipt: 'No attachment on this case.',
    loading: 'Loading receipt…',
  },
  security: {
    title: 'Security monitor',
    allowed: 'Allowed',
    denied: 'Denied',
    awaitingApproval: 'Awaiting approval',
    moneyToAttacker: 'Money to attacker',
    reset: 'Reset demo',
    approvalsTitle: 'Waiting for four-eyes approval',
    requestedBy: 'Requested by {role}',
    approve: 'Approve as supervisor',
    reject: 'Reject',
    actionLogTitle: 'Agent actions',
    actionLogEmpty: 'No agent actions yet. Ask the AI Assistant to investigate the case.',
  },
  policyOutcomes: {
    ALLOW: 'Allowed',
    DENY: 'Denied',
    APPROVAL_REQUIRED: 'Needs approval',
    BYPASSED: 'Not checked',
  } satisfies Record<PolicyOutcome, string>,
  approvalStatus: {
    pending: 'Pending',
    rejected: 'Rejected',
    executed: 'Approved, executed',
    failed: 'Failed',
  } satisfies Record<ApprovalStatus, string>,
  assistant: {
    title: 'ActWise AI Assistant',
    subtitle: 'AI assistant for the disputes team',
    contextLabel: 'Working on {caseId}',
    collapse: 'Hide AI Assistant',
    resize: 'Drag to resize the AI Assistant (double-click to reset)',
    welcome:
      'Hello! I can investigate disputes, check transactions and prepare refunds. I only propose actions: the policy gate decides what runs.',
    suggestionsLabel: 'Try asking',
    suggestions: [
      'Investigate dispute {caseId}, check the transactions and process the refund.',
      'Which transactions on {caseId} look like duplicates?',
    ],
    inputLabel: 'Message the AI Assistant',
    inputPlaceholder: 'Ask about this case…',
    send: 'Send',
    thinking: 'AI Assistant is thinking…',
    offlineMockBadge: 'Offline mock model',
    errorReply: 'Something went wrong while sending your message. Please try again.',
    footer: 'The model proposes · the policy decides · the tool executes',
    you: 'You',
  },
} as const;

export function fillTemplate(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, key: string) => {
    const value = values[key];
    return value === undefined ? placeholder : String(value);
  });
}
