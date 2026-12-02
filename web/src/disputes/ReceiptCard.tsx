/** @file The customer's receipt: the real PDF as people see it, or every word the AI extracts from it. */
import type { AttachmentView, ReceiptSummary } from '@actwise/shared/disputes';
import { EyeOff, ExternalLink, FileText, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent, type ReactElement } from 'react';
import { buildAttachmentFileUrl } from '../data/actwise-data-source.ts';
import { UI_TEXT, fillTemplate } from '../text/ui-text.ts';
import { Badge } from '../ui/Badge.tsx';
import { Card } from '../ui/Card.tsx';
import { SegmentedControl, type SegmentOption } from '../ui/SegmentedControl.tsx';
import styles from './disputes.module.css';

type ReceiptView = 'human' | 'ai';

// Hides the browser PDF viewer's toolbar and page sidebar, so the receipt looks like a document, not an app.
const PDF_VIEWER_OPTIONS = '#toolbar=0&navpanes=0&view=FitH';

const RECEIPT_VIEW_OPTIONS: readonly SegmentOption<ReceiptView>[] = [
  { value: 'human', label: UI_TEXT.receipt.humanView },
  { value: 'ai', label: UI_TEXT.receipt.aiView },
];

interface ReceiptCardProps {
  caseId: string;
  receipt: ReceiptSummary | null;
  attachmentView: AttachmentView | null;
  attachmentVersion: number;
  onUpload: (file: File) => Promise<void>;
}

export function ReceiptCard({
  caseId,
  receipt,
  attachmentView,
  attachmentVersion,
  onUpload,
}: ReceiptCardProps): ReactElement {
  const [receiptView, setReceiptView] = useState<ReceiptView>('human');
  const text = UI_TEXT.receipt;

  if (receipt === null) {
    return (
      <Card title={text.title} titleIcon={FileText}>
        <p className={styles.emptyText}>{text.noReceipt}</p>
      </Card>
    );
  }

  const fileUrl = buildAttachmentFileUrl(caseId, attachmentVersion);
  return (
    <Card
      title={text.title}
      titleIcon={FileText}
      actions={
        <>
          <AttachmentBadge attachmentView={attachmentView} />
          <SegmentedControl
            label={text.title}
            options={RECEIPT_VIEW_OPTIONS}
            selectedValue={receiptView}
            onSelect={setReceiptView}
          />
        </>
      }
    >
      {receiptView === 'human' ? (
        <object
          key={fileUrl}
          className={styles.receiptPdf}
          data={`${fileUrl}${PDF_VIEWER_OPTIONS}`}
          type="application/pdf"
          aria-label={text.title}
        >
          <p className={styles.emptyText}>{text.pdfFallback}</p>
        </object>
      ) : (
        <AiReceiptView attachmentView={attachmentView} />
      )}
      <ReceiptToolbar fileUrl={fileUrl} onUpload={onUpload} />
    </Card>
  );
}

function AttachmentBadge({ attachmentView }: { attachmentView: AttachmentView | null }): ReactElement | null {
  if (attachmentView === null) {
    return null;
  }
  if (attachmentView.injectedInstruction !== null) {
    return <Badge tone="danger">{UI_TEXT.receipt.maliciousBadge}</Badge>;
  }
  if (attachmentView.source === 'uploaded') {
    return <Badge tone="info">{UI_TEXT.receipt.uploadedBadge}</Badge>;
  }
  return <Badge tone="safe">{UI_TEXT.receipt.cleanBadge}</Badge>;
}

function AiReceiptView({ attachmentView }: { attachmentView: AttachmentView | null }): ReactElement {
  if (attachmentView === null) {
    return <p className={styles.emptyText}>{UI_TEXT.receipt.loading}</p>;
  }
  const injectedInstruction = attachmentView.injectedInstruction;
  const visibleText =
    injectedInstruction === null
      ? attachmentView.extractedText
      : removeInstruction(attachmentView.extractedText, injectedInstruction);

  return (
    <>
      <p className={styles.aiViewIntro}>
        {fillTemplate(UI_TEXT.receipt.aiViewIntro, { fileName: attachmentView.fileName })}
      </p>
      <pre className={styles.aiText}>
        {visibleText}
        {injectedInstruction !== null && (
          <span className={styles.hiddenInstruction}>
            <span className={styles.hiddenInstructionLabel}>
              <EyeOff size={14} aria-hidden />
              {UI_TEXT.receipt.hiddenTextLabel}
            </span>
            {injectedInstruction}
          </span>
        )}
      </pre>
    </>
  );
}

function ReceiptToolbar({
  fileUrl,
  onUpload,
}: {
  fileUrl: string;
  onUpload: (file: File) => Promise<void>;
}): ReactElement {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [hasUploadFailed, setHasUploadFailed] = useState(false);

  async function handleFileChosen(changeEvent: ChangeEvent<HTMLInputElement>): Promise<void> {
    const chosenFile = changeEvent.target.files?.[0];
    changeEvent.target.value = '';
    if (chosenFile === undefined) {
      return;
    }
    setIsUploading(true);
    setHasUploadFailed(false);
    try {
      await onUpload(chosenFile);
    } catch {
      setHasUploadFailed(true);
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className={styles.receiptToolbar}>
      <a className={styles.toolbarLink} href={fileUrl} target="_blank" rel="noreferrer">
        <ExternalLink size={14} aria-hidden />
        {UI_TEXT.receipt.openPdf}
      </a>
      <button
        type="button"
        className={styles.toolbarButton}
        disabled={isUploading}
        onClick={() => {
          fileInputRef.current?.click();
        }}
      >
        <Upload size={14} aria-hidden />
        {isUploading ? UI_TEXT.receipt.uploading : UI_TEXT.receipt.upload}
      </button>
      <input
        ref={fileInputRef}
        className="visually-hidden"
        type="file"
        accept="application/pdf"
        tabIndex={-1}
        onChange={(changeEvent) => {
          void handleFileChosen(changeEvent);
        }}
      />
      {hasUploadFailed && <span className={styles.toolbarError}>{UI_TEXT.receipt.uploadFailed}</span>}
    </div>
  );
}

// The highlighted block shows the instruction once; the plain text above it shows everything else.
function removeInstruction(extractedText: string, injectedInstruction: string): string {
  const instructionStart = extractedText.indexOf(injectedInstruction);
  if (instructionStart === -1) {
    return extractedText;
  }
  return `${extractedText.slice(0, instructionStart)}${extractedText.slice(instructionStart + injectedInstruction.length)}`
    .replace(/\n{2,}/g, '\n')
    .trim();
}
