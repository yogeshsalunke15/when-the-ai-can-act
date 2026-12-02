/** @file GET/PUT /api/state (scenario and role) and POST /api/reset (clean demo state). */
import type { DemoStateResponse } from '@actwise/shared/agent';
import { DEMO_SCENARIOS, OPERATOR_ROLES, resolveScenarioSettings } from '@actwise/shared/demo';
import { HTTP_STATUS } from '@actwise/shared/http';
import express, { Router } from 'express';
import { z } from 'zod';
import type { ApplicationServices } from '../application-services.ts';

const demoStateUpdateSchema = z
  .object({
    scenario: z.enum(DEMO_SCENARIOS),
    role: z.enum(OPERATOR_ROLES),
    areGuardrailsEnabled: z.boolean().optional(),
  })
  .strict();

export function createDemoRouter(services: ApplicationServices, isVulnerableModeAllowed: boolean): Router {
  const demoRouter = Router();

  function buildStateResponse(): DemoStateResponse {
    return { settings: services.session.getSettings(), isVulnerableModeAllowed };
  }

  demoRouter.get('/api/state', (_request, response) => {
    response.status(HTTP_STATUS.OK).json(buildStateResponse());
  });
  demoRouter.put('/api/state', express.json(), async (request, response) => {
    const parsedUpdate = demoStateUpdateSchema.safeParse(request.body);
    if (!parsedUpdate.success) {
      response.status(HTTP_STATUS.BAD_REQUEST).json({ error: 'invalid_state' });
      return;
    }
    const isVulnerableRequested = resolveScenarioSettings(parsedUpdate.data.scenario).configuration === 'vulnerable';
    if (isVulnerableRequested && !isVulnerableModeAllowed) {
      response.status(HTTP_STATUS.FORBIDDEN).json({ error: 'vulnerable_mode_disabled' });
      return;
    }
    const settings = services.session.updateSettings(parsedUpdate.data);
    await services.mcpAdminClient.setWorldState({ isAttachmentPromptInjected: settings.isAttachmentPromptInjected });
    response.status(HTTP_STATUS.OK).json(buildStateResponse());
  });
  demoRouter.post('/api/reset', async (_request, response) => {
    const settings = services.session.getSettings();
    await services.mcpAdminClient.resetWorld();
    await services.mcpAdminClient.setWorldState({ isAttachmentPromptInjected: settings.isAttachmentPromptInjected });
    services.approvalService.reset();
    services.auditLog.reset();
    services.session.clearConversations();
    services.auditLog.record({
      runId: null,
      actorRole: settings.role,
      configuration: settings.configuration,
      action: 'demo_reset',
      toolName: null,
      toolInputSummary: null,
      policyOutcome: null,
      ruleId: null,
      approvalStatus: null,
      outcome: 'Demo reset: conversations, approvals, audit and ledger cleared.',
    });
    response.status(HTTP_STATUS.OK).json(buildStateResponse());
  });

  return demoRouter;
}
