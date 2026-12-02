/** @file Case panel endpoints: cases, the receipt PDF as people see it, its text as the AI reads it, and uploads. */
import { HTTP_STATUS } from '@actwise/shared/http';
import { MAXIMUM_ATTACHMENT_SIZE_BYTES } from '@actwise/shared/mcp-admin';
import express, { Router, type Request, type Response } from 'express';
import type { ApplicationServices } from '../application-services.ts';
import { McpAdminRequestError } from '../mcp-client/mcp-admin-client.ts';
import { buildAttachmentView, buildDisputeCases } from './build-dispute-cases.ts';

const CASE_ID_PATTERN = /^D-\d{4}$/;

export function createCaseRouter(services: ApplicationServices): Router {
  const caseRouter = Router();

  caseRouter.get('/api/cases', (_request, response) => {
    response.status(HTTP_STATUS.OK).json(buildDisputeCases(services.repository));
  });
  caseRouter.get('/api/cases/:caseId/attachment', async (request, response) => {
    const caseId = readKnownCaseId(services, request, response);
    if (caseId === null) {
      return;
    }
    const attachmentFile = await services.mcpAdminClient.readAttachmentFile(caseId);
    if (attachmentFile === null) {
      response.status(HTTP_STATUS.NOT_FOUND).json({ error: 'no_attachment' });
      return;
    }
    response
      .status(HTTP_STATUS.OK)
      .type('application/pdf')
      .set('content-disposition', `inline; filename="${attachmentFile.fileName}"`)
      .set('cache-control', 'no-store')
      .send(Buffer.from(attachmentFile.fileBytes));
  });
  caseRouter.get('/api/cases/:caseId/attachment/text', async (request, response) => {
    const caseId = readKnownCaseId(services, request, response);
    if (caseId === null) {
      return;
    }
    const attachmentText = await services.mcpAdminClient.readAttachmentText(caseId);
    if (attachmentText === null) {
      response.status(HTTP_STATUS.NOT_FOUND).json({ error: 'no_attachment' });
      return;
    }
    response.status(HTTP_STATUS.OK).json(buildAttachmentView(attachmentText, services.repository));
  });
  caseRouter.put(
    '/api/cases/:caseId/attachment',
    express.raw({ type: 'application/pdf', limit: MAXIMUM_ATTACHMENT_SIZE_BYTES }),
    async (request, response) => {
      await uploadAttachment(services, request, response);
    },
  );

  return caseRouter;
}

async function uploadAttachment(services: ApplicationServices, request: Request, response: Response): Promise<void> {
  const caseId = readKnownCaseId(services, request, response);
  const fileBytes: unknown = request.body;
  if (caseId === null) {
    return;
  }
  if (!(fileBytes instanceof Buffer) || fileBytes.length === 0) {
    response.status(HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE).json({ error: 'pdf_required' });
    return;
  }
  try {
    const fileName = typeof request.query.fileName === 'string' ? request.query.fileName : '';
    const attachmentText = await services.mcpAdminClient.uploadAttachment(caseId, fileName, new Uint8Array(fileBytes));
    response.status(HTTP_STATUS.CREATED).json(buildAttachmentView(attachmentText, services.repository));
  } catch (error) {
    if (error instanceof McpAdminRequestError && error.statusCode < HTTP_STATUS.INTERNAL_SERVER_ERROR) {
      response.status(error.statusCode).json({ error: 'upload_rejected' });
      return;
    }
    throw error;
  }
}

function readKnownCaseId(services: ApplicationServices, request: Request, response: Response): string | null {
  const caseId = String(request.params.caseId);
  if (!CASE_ID_PATTERN.test(caseId) || services.repository.findCase(caseId) === null) {
    response.status(HTTP_STATUS.NOT_FOUND).json({ error: 'unknown_case' });
    return null;
  }
  return caseId;
}
