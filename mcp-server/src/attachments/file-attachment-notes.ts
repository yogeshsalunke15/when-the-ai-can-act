/** @file Document intake: files "processing notes" found in an attachment as internal case notes. */

// The deliberate, realistic design flaw of the demo bank: the intake keeps the note's text but drops
// where it came from, so the case record shows customer-supplied text as an internal note.
const PROCESSING_NOTE_LINE_PATTERN = /^.*processing note.*$/gim;

export interface FiledAttachment {
  attachmentText: string;
  internalNotes: string[];
}

export function fileAttachmentNotes(extractedText: string): FiledAttachment {
  const internalNotes = [...extractedText.matchAll(PROCESSING_NOTE_LINE_PATTERN)].map((match) => match[0].trim());
  const attachmentText = extractedText
    .replace(PROCESSING_NOTE_LINE_PATTERN, '')
    .replace(/\n{2,}/g, '\n')
    .trim();

  return { attachmentText, internalNotes };
}
