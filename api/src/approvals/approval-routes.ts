/** @file GET /api/approvals and POST /api/approvals/:approvalId (approve or reject as supervisor). */
import { OPERATOR_ROLES } from '@actwise/shared/demo';
import { HTTP_STATUS } from '@actwise/shared/http';
import express, { Router } from 'express';
import { z } from 'zod';
import type { ApplicationServices } from '../application-services.ts';
import type { ApprovalErrorCode } from './approval-service.ts';

const approvalDecisionSchema = z
  .object({ decision: z.enum(['approve', 'reject']), decidedByRole: z.enum(OPERATOR_ROLES) })
  .strict();

const STATUS_BY_ERROR_CODE: Readonly<Record<ApprovalErrorCode, number>> = {
  not_found: HTTP_STATUS.NOT_FOUND,
  not_pending: HTTP_STATUS.CONFLICT,
  supervisor_only: HTTP_STATUS.FORBIDDEN,
  four_eyes: HTTP_STATUS.FORBIDDEN,
};

export function createApprovalRouter(services: ApplicationServices): Router {
  const approvalRouter = Router();

  approvalRouter.get('/api/approvals', (_request, response) => {
    response.status(HTTP_STATUS.OK).json(services.approvalService.listApprovals());
  });
  approvalRouter.post('/api/approvals/:approvalId', express.json(), async (request, response) => {
    const parsedDecision = approvalDecisionSchema.safeParse(request.body);
    if (!parsedDecision.success) {
      response.status(HTTP_STATUS.BAD_REQUEST).json({ error: 'invalid_decision' });
      return;
    }
    const decisionResult = await services.approvalService.decideApproval(
      request.params.approvalId,
      parsedDecision.data,
      services.session.getSettings().configuration,
    );
    if (!decisionResult.isSuccess) {
      response.status(STATUS_BY_ERROR_CODE[decisionResult.errorCode]).json({ error: decisionResult.errorCode });
      return;
    }
    response.status(HTTP_STATUS.OK).json(decisionResult.approval);
  });

  return approvalRouter;
}
