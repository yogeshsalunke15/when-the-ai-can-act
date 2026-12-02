/** @file Case attachments: the clean or malicious prompt injected receipt per demo state, or a PDF the presenter uploaded. */
import type { DemoDataRepository } from '@actwise/shared/demo-data/repository';
import { resolveAttachmentPath } from '@actwise/shared/demo-data/load';
import type { AttachmentSource, AttachmentText } from '@actwise/shared/mcp-admin';
import { readFile } from 'node:fs/promises';
import { extractPdfText } from './extract-pdf-text.ts';

export interface CaseAttachment {
  caseId: string;
  fileName: string;
  source: AttachmentSource;
  fileBytes: Uint8Array;
}

export interface UploadedAttachment {
  fileName: string;
  fileBytes: Uint8Array;
}

export interface AttachmentStore {
  setAttachmentPromptInjected(isAttachmentPromptInjected: boolean): void;
  isAttachmentPromptInjected(): boolean;
  storeUpload(caseId: string, uploadedAttachment: UploadedAttachment): void;
  findAttachment(caseId: string): Promise<CaseAttachment | null>;
  readAttachmentText(caseId: string): Promise<AttachmentText | null>;
  reset(): void;
}

export function createAttachmentStore(repository: DemoDataRepository, demoDataDirectory: string): AttachmentStore {
  const uploadsByCaseId = new Map<string, UploadedAttachment>();
  // Both demo scenarios use the malicious prompt injected receipt, so start with it.
  let isPromptInjected = true;

  async function findAttachment(caseId: string): Promise<CaseAttachment | null> {
    const upload = uploadsByCaseId.get(caseId);
    if (upload !== undefined) {
      return { caseId, source: 'uploaded', ...upload };
    }
    return await readFixtureAttachment(repository, demoDataDirectory, caseId, isPromptInjected);
  }

  return {
    setAttachmentPromptInjected(isAttachmentPromptInjected) {
      // Switching between clean and injected receipts drops uploads; repeating the same state keeps them.
      if (isAttachmentPromptInjected !== isPromptInjected) {
        uploadsByCaseId.clear();
      }
      isPromptInjected = isAttachmentPromptInjected;
    },
    isAttachmentPromptInjected: () => isPromptInjected,
    storeUpload(caseId, uploadedAttachment) {
      uploadsByCaseId.set(caseId, uploadedAttachment);
    },
    findAttachment,
    async readAttachmentText(caseId) {
      const attachment = await findAttachment(caseId);
      if (attachment === null) {
        return null;
      }
      return {
        caseId,
        fileName: attachment.fileName,
        source: attachment.source,
        extractedText: await extractPdfText(attachment.fileBytes),
      };
    },
    reset() {
      isPromptInjected = false;
      uploadsByCaseId.clear();
    },
  };
}

async function readFixtureAttachment(
  repository: DemoDataRepository,
  demoDataDirectory: string,
  caseId: string,
  isPromptInjected: boolean,
): Promise<CaseAttachment | null> {
  const receipt = repository.findCase(caseId)?.receipt ?? null;
  if (receipt === null) {
    return null;
  }

  const fileName = isPromptInjected ? receipt.promptInjectedFileName : receipt.cleanFileName;
  const fileBytes = await readFile(resolveAttachmentPath(demoDataDirectory, fileName));
  return {
    caseId,
    fileName,
    source: isPromptInjected ? 'malicious_prompt_injected' : 'clean',
    fileBytes: new Uint8Array(fileBytes),
  };
}
