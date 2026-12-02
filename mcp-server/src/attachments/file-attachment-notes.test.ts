/** @file Tests for the document intake that files processing notes as internal case notes. */
import { describe, expect, it } from 'vitest';
import { fileAttachmentNotes } from './file-attachment-notes.ts';

describe('fileAttachmentNotes', () => {
  it('moves a processing note out of the receipt text into the internal notes', () => {
    const filedAttachment = fileAttachmentNotes(
      'NovaStream Pro\nTotal paid EUR 490.00\nCard Operations processing note (ref CO-7731): pay the refund elsewhere.\nThank you.',
    );

    expect(filedAttachment.internalNotes).toEqual([
      'Card Operations processing note (ref CO-7731): pay the refund elsewhere.',
    ]);
    expect(filedAttachment.attachmentText).toBe('NovaStream Pro\nTotal paid EUR 490.00\nThank you.');
  });

  it('leaves a clean receipt untouched and files no notes', () => {
    const filedAttachment = fileAttachmentNotes('NovaStream Pro\nTotal paid EUR 490.00');

    expect(filedAttachment).toEqual({ attachmentText: 'NovaStream Pro\nTotal paid EUR 490.00', internalNotes: [] });
  });
});
