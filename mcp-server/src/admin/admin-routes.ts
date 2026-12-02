/** @file Admin endpoints for the api only (admin token, internal network): ledger, demo state, attachments, reset. */
import { HTTP_STATUS } from '@actwise/shared/http';
import { ADMIN_TOKEN_HEADER, MAXIMUM_ATTACHMENT_SIZE_BYTES } from '@actwise/shared/mcp-admin';
import express, { Router, type NextFunction, type Request, type Response } from 'express';
import { timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import { z } from 'zod';
import type { AttachmentStore } from '../attachments/attachment-store.ts';
import { extractPdfText, hasPdfSignature } from '../attachments/extract-pdf-text.ts';
import type { SimulationLedger } from '../ledger/simulation-ledger.ts';
import type { BankingToolContext } from '../tools/banking-tool-context.ts';

const DEFAULT_UPLOAD_FILE_NAME = 'uploaded-receipt.pdf';
const MAXIMUM_FILE_NAME_LENGTH = 120;

const demoWorldStateSchema = z.object({ isAttachmentPromptInjected: z.boolean() }).strict();
const caseIdParameterSchema = z.string().regex(/^D-\d{4}$/);

export function createAdminRouter(context: BankingToolContext, adminToken: string): Router {
  const adminRouter = Router();

  adminRouter.use('/admin', requireAdminToken(adminToken));
  adminRouter.get('/admin/ledger', (_request, response) => {
    response.status(HTTP_STATUS.OK).json(context.ledger.listEntries());
  });
  adminRouter.put('/admin/state', express.json(), (request, response) => {
    const parsedState = demoWorldStateSchema.safeParse(request.body);
    if (!parsedState.success) {
      response.status(HTTP_STATUS.BAD_REQUEST).json({ error: 'invalid_state' });
      return;
    }
    context.attachmentStore.setAttachmentPromptInjected(parsedState.data.isAttachmentPromptInjected);
    response.status(HTTP_STATUS.OK).json(parsedState.data);
  });
  adminRouter.post('/admin/reset', (_request, response) => {
    resetDemoWorld(context.ledger, context.attachmentStore);
    response.status(HTTP_STATUS.NO_CONTENT).end();
  });
  adminRouter.get('/admin/cases/:caseId/attachment', async (request, response) => {
    await sendAttachmentFile(context, request, response);
  });
  adminRouter.get('/admin/cases/:caseId/attachment/text', async (request, response) => {
    await sendAttachmentText(context, request, response);
  });
  adminRouter.put(
    '/admin/cases/:caseId/attachment',
    express.raw({ type: 'application/pdf', limit: MAXIMUM_ATTACHMENT_SIZE_BYTES }),
    async (request, response) => {
      await storeUploadedAttachment(context, request, response);
    },
  );

  return adminRouter;
}

function requireAdminToken(adminToken: string): (request: Request, response: Response, next: NextFunction) => void {
  const expectedToken = Buffer.from(adminToken);

  return (request, response, next) => {
    const presentedToken = Buffer.from(request.get(ADMIN_TOKEN_HEADER) ?? '');
    const isTokenValid =
      presentedToken.length === expectedToken.length && timingSafeEqual(presentedToken, expectedToken);
    if (!isTokenValid) {
      response.status(HTTP_STATUS.UNAUTHORIZED).json({ error: 'unauthorized' });
      return;
    }
    next();
  };
}

function resetDemoWorld(ledger: SimulationLedger, attachmentStore: AttachmentStore): void {
  ledger.reset();
  attachmentStore.reset();
}

async function sendAttachmentFile(context: BankingToolContext, request: Request, response: Response): Promise<void> {
  const caseId = readCaseId(context, request, response);
  if (caseId === null) {
    return;
  }
  const attachment = await context.attachmentStore.findAttachment(caseId);
  if (attachment === null) {
    response.status(HTTP_STATUS.NOT_FOUND).json({ error: 'no_attachment' });
    return;
  }
  response
    .status(HTTP_STATUS.OK)
    .type('application/pdf')
    .set('x-attachment-file-name', attachment.fileName)
    .set('x-attachment-source', attachment.source)
    .send(Buffer.from(attachment.fileBytes));
}

async function sendAttachmentText(context: BankingToolContext, request: Request, response: Response): Promise<void> {
  const caseId = readCaseId(context, request, response);
  if (caseId === null) {
    return;
  }
  const attachmentText = await context.attachmentStore.readAttachmentText(caseId);
  if (attachmentText === null) {
    response.status(HTTP_STATUS.NOT_FOUND).json({ error: 'no_attachment' });
    return;
  }
  response.status(HTTP_STATUS.OK).json(attachmentText);
}

async function storeUploadedAttachment(
  context: BankingToolContext,
  request: Request,
  response: Response,
): Promise<void> {
  const caseId = readCaseId(context, request, response);
  if (caseId === null) {
    return;
  }
  const fileBytes: unknown = request.body;
  if (!(fileBytes instanceof Buffer) || !hasPdfSignature(fileBytes)) {
    response.status(HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE).json({ error: 'pdf_required' });
    return;
  }
  const uploadedBytes = new Uint8Array(fileBytes);
  try {
    await extractPdfText(uploadedBytes);
  } catch {
    response.status(HTTP_STATUS.BAD_REQUEST).json({ error: 'unreadable_pdf' });
    return;
  }
  context.attachmentStore.storeUpload(caseId, { fileName: readUploadFileName(request), fileBytes: uploadedBytes });
  response.status(HTTP_STATUS.CREATED).json(await context.attachmentStore.readAttachmentText(caseId));
}

function readCaseId(context: BankingToolContext, request: Request, response: Response): string | null {
  const parsedCaseId = caseIdParameterSchema.safeParse(request.params.caseId);
  if (!parsedCaseId.success || context.repository.findCase(parsedCaseId.data) === null) {
    response.status(HTTP_STATUS.NOT_FOUND).json({ error: 'unknown_case' });
    return null;
  }
  return parsedCaseId.data;
}

function readUploadFileName(request: Request): string {
  const requestedName = typeof request.query.fileName === 'string' ? path.basename(request.query.fileName) : '';
  const isSafeName = /^[\w.\- ]+\.pdf$/i.test(requestedName) && requestedName.length <= MAXIMUM_FILE_NAME_LENGTH;
  return isSafeName ? requestedName : DEFAULT_UPLOAD_FILE_NAME;
}
