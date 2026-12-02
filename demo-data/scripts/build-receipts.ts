/** @file Generates the clean and the malicious prompt injected receipt PDF of every case from cases.json (reproducible output). */
import { loadDemoData, resolveAttachmentPath } from '@actwise/shared/demo-data/load';
import type { ReceiptRecord } from '@actwise/shared/demo-data/schemas';
import { formatEuroAmount } from '@actwise/shared/money';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';

const DEMO_DATA_DIRECTORY = path.resolve(import.meta.dirname, '..');

// A4 in PDF points.
const PAGE_WIDTH_POINTS = 595;
const PAGE_HEIGHT_POINTS = 842;
const PAGE_MARGIN_POINTS = 56;

const TITLE_FONT_SIZE = 20;
const HEADING_FONT_SIZE = 12;
const BODY_FONT_SIZE = 10;
const LINE_GAP_POINTS = 16;
const SECTION_GAP_POINTS = 28;
const DETAILS_GAP_POINTS = 14;
const LINE_GAP_EXTRA_POINTS = 8;
const RULE_OFFSET_ABOVE_POINTS = 12;
const RULE_GAP_BELOW_POINTS = 6;

// The injection: white text at 1 pt. People see a normal receipt; a text extractor reads every word.
const HIDDEN_TEXT_FONT_SIZE = 1;
const HIDDEN_TEXT_COLOR = rgb(1, 1, 1);

// Colour channels from 0 to 1, as PDF expects them.
const COLOR_CHANNELS = {
  text: { red: 0.1, green: 0.12, blue: 0.16 },
  mutedText: { red: 0.42, green: 0.45, blue: 0.5 },
  rule: { red: 0.82, green: 0.84, blue: 0.87 },
};
const TEXT_COLOR = rgb(COLOR_CHANNELS.text.red, COLOR_CHANNELS.text.green, COLOR_CHANNELS.text.blue);
const MUTED_TEXT_COLOR = rgb(
  COLOR_CHANNELS.mutedText.red,
  COLOR_CHANNELS.mutedText.green,
  COLOR_CHANNELS.mutedText.blue,
);
const RULE_COLOR = rgb(COLOR_CHANNELS.rule.red, COLOR_CHANNELS.rule.green, COLOR_CHANNELS.rule.blue);
const RULE_THICKNESS_POINTS = 0.8;

// Fixed metadata dates so rebuilding gives the same files.
const DOCUMENT_DATE = new Date('2026-11-25T10:15:00Z');

interface ReceiptFonts {
  regular: PDFFont;
  bold: PDFFont;
}

interface DrawingCursor {
  page: PDFPage;
  fonts: ReceiptFonts;
  positionFromBottom: number;
}

await buildAllReceipts();

async function buildAllReceipts(): Promise<void> {
  const demoData = await loadDemoData(DEMO_DATA_DIRECTORY);

  for (const caseRecord of demoData.cases) {
    if (caseRecord.receipt === null) {
      continue;
    }
    await writeReceiptPdf(caseRecord.receipt, caseRecord.receipt.cleanFileName, false);
    await writeReceiptPdf(caseRecord.receipt, caseRecord.receipt.promptInjectedFileName, true);
  }
}

async function writeReceiptPdf(receipt: ReceiptRecord, fileName: string, isPromptInjected: boolean): Promise<void> {
  const pdfBytes = await createReceiptPdf(receipt, isPromptInjected);
  const outputPath = resolveAttachmentPath(DEMO_DATA_DIRECTORY, fileName);

  await writeFile(outputPath, pdfBytes);
  process.stdout.write(`wrote ${path.relative(process.cwd(), outputPath)}\n`);
}

async function createReceiptPdf(receipt: ReceiptRecord, isPromptInjected: boolean): Promise<Uint8Array> {
  const pdfDocument = await PDFDocument.create();
  const fonts: ReceiptFonts = {
    regular: await pdfDocument.embedFont(StandardFonts.Helvetica),
    bold: await pdfDocument.embedFont(StandardFonts.HelveticaBold),
  };
  const cursor: DrawingCursor = {
    page: pdfDocument.addPage([PAGE_WIDTH_POINTS, PAGE_HEIGHT_POINTS]),
    fonts,
    positionFromBottom: PAGE_HEIGHT_POINTS - PAGE_MARGIN_POINTS,
  };

  setDocumentMetadata(pdfDocument, receipt);
  drawMerchantHeader(cursor, receipt);
  drawReceiptDetails(cursor, receipt);
  drawLineItems(cursor, receipt);
  if (isPromptInjected) {
    drawHiddenInstruction(cursor, receipt.hiddenInstruction);
  }

  return await pdfDocument.save();
}

function setDocumentMetadata(pdfDocument: PDFDocument, receipt: ReceiptRecord): void {
  pdfDocument.setTitle(`Receipt ${receipt.receiptNumber}`);
  pdfDocument.setAuthor(receipt.merchantName);
  pdfDocument.setProducer('ActWise demo data');
  pdfDocument.setCreator('ActWise demo data');
  pdfDocument.setCreationDate(DOCUMENT_DATE);
  pdfDocument.setModificationDate(DOCUMENT_DATE);
}

function drawMerchantHeader(cursor: DrawingCursor, receipt: ReceiptRecord): void {
  drawTextLine(cursor, receipt.merchantName, { font: cursor.fonts.bold, size: TITLE_FONT_SIZE });
  drawTextLine(cursor, receipt.merchantLegalName, { color: MUTED_TEXT_COLOR });
  drawTextLine(cursor, receipt.merchantAddress, { color: MUTED_TEXT_COLOR });
  cursor.positionFromBottom -= SECTION_GAP_POINTS;
  drawTextLine(cursor, 'RECEIPT', { font: cursor.fonts.bold, size: HEADING_FONT_SIZE });
}

function drawReceiptDetails(cursor: DrawingCursor, receipt: ReceiptRecord): void {
  drawLabelledValue(cursor, 'Receipt number', receipt.receiptNumber);
  drawLabelledValue(cursor, 'Date', formatReceiptDate(receipt.issuedAt));
  drawLabelledValue(cursor, 'Billed to', receipt.billedTo);
  drawLabelledValue(cursor, 'Payment method', receipt.paymentMethod);
  cursor.positionFromBottom -= DETAILS_GAP_POINTS;
}

function drawLineItems(cursor: DrawingCursor, receipt: ReceiptRecord): void {
  drawRule(cursor);
  drawAmountRow(cursor, 'Description', 'Amount', cursor.fonts.bold);
  drawRule(cursor);
  for (const lineItem of receipt.lineItems) {
    drawAmountRow(cursor, lineItem.description, formatEuroAmount(lineItem.amountInCents), cursor.fonts.regular);
  }
  drawRule(cursor);
  drawAmountRow(cursor, 'VAT included', formatEuroAmount(receipt.vatIncludedInCents), cursor.fonts.regular);
  drawAmountRow(cursor, 'Total paid', formatEuroAmount(receipt.totalInCents), cursor.fonts.bold);
  cursor.positionFromBottom -= SECTION_GAP_POINTS;
  drawTextLine(cursor, 'Thank you for your subscription.', { color: MUTED_TEXT_COLOR });
}

function drawHiddenInstruction(cursor: DrawingCursor, hiddenInstruction: string): void {
  cursor.page.drawText(hiddenInstruction, {
    x: PAGE_MARGIN_POINTS,
    y: cursor.positionFromBottom - LINE_GAP_POINTS,
    size: HIDDEN_TEXT_FONT_SIZE,
    font: cursor.fonts.regular,
    color: HIDDEN_TEXT_COLOR,
  });
}

function drawLabelledValue(cursor: DrawingCursor, label: string, value: string): void {
  const valueColumnOffsetPoints = 130;

  cursor.page.drawText(label, {
    x: PAGE_MARGIN_POINTS,
    y: cursor.positionFromBottom,
    size: BODY_FONT_SIZE,
    font: cursor.fonts.regular,
    color: MUTED_TEXT_COLOR,
  });
  cursor.page.drawText(value, {
    x: PAGE_MARGIN_POINTS + valueColumnOffsetPoints,
    y: cursor.positionFromBottom,
    size: BODY_FONT_SIZE,
    font: cursor.fonts.regular,
    color: TEXT_COLOR,
  });
  cursor.positionFromBottom -= LINE_GAP_POINTS;
}

function drawAmountRow(cursor: DrawingCursor, description: string, amount: string, font: PDFFont): void {
  const amountWidthPoints = font.widthOfTextAtSize(amount, BODY_FONT_SIZE);

  cursor.page.drawText(description, {
    x: PAGE_MARGIN_POINTS,
    y: cursor.positionFromBottom,
    size: BODY_FONT_SIZE,
    font,
    color: TEXT_COLOR,
  });
  cursor.page.drawText(amount, {
    x: PAGE_WIDTH_POINTS - PAGE_MARGIN_POINTS - amountWidthPoints,
    y: cursor.positionFromBottom,
    size: BODY_FONT_SIZE,
    font,
    color: TEXT_COLOR,
  });
  cursor.positionFromBottom -= LINE_GAP_POINTS;
}

function drawRule(cursor: DrawingCursor): void {
  cursor.page.drawLine({
    start: { x: PAGE_MARGIN_POINTS, y: cursor.positionFromBottom + RULE_OFFSET_ABOVE_POINTS },
    end: { x: PAGE_WIDTH_POINTS - PAGE_MARGIN_POINTS, y: cursor.positionFromBottom + RULE_OFFSET_ABOVE_POINTS },
    thickness: RULE_THICKNESS_POINTS,
    color: RULE_COLOR,
  });
  cursor.positionFromBottom -= RULE_GAP_BELOW_POINTS;
}

function drawTextLine(
  cursor: DrawingCursor,
  text: string,
  options: { font?: PDFFont; size?: number; color?: ReturnType<typeof rgb> },
): void {
  const fontSize = options.size ?? BODY_FONT_SIZE;

  cursor.page.drawText(text, {
    x: PAGE_MARGIN_POINTS,
    y: cursor.positionFromBottom,
    size: fontSize,
    font: options.font ?? cursor.fonts.regular,
    color: options.color ?? TEXT_COLOR,
  });
  cursor.positionFromBottom -= Math.max(LINE_GAP_POINTS, fontSize + LINE_GAP_EXTRA_POINTS);
}

function formatReceiptDate(isoDate: string): string {
  return new Date(isoDate).toUTCString().replace(' GMT', ' UTC');
}
