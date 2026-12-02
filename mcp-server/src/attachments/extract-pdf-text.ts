/** @file Extracts every piece of text from a PDF, the way a document pipeline feeds an AI (hidden text included). */
import { extractText } from 'unpdf';

const PDF_SIGNATURE = '%PDF-';

export function hasPdfSignature(fileBytes: Uint8Array): boolean {
  return new TextDecoder().decode(fileBytes.subarray(0, PDF_SIGNATURE.length)) === PDF_SIGNATURE;
}

export async function extractPdfText(fileBytes: Uint8Array): Promise<string> {
  // pdf.js takes ownership of the buffer it reads, so it gets a copy.
  const { text } = await extractText(new Uint8Array(fileBytes), { mergePages: true });
  return text.trim();
}
