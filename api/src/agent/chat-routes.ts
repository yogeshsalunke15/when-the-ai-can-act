/** @file POST /api/chat: runs one agent turn for the case open on screen and returns the answer and events. */
import type { ChatResponse } from '@actwise/shared/agent';
import { HTTP_STATUS } from '@actwise/shared/http';
import type { Logger } from '@actwise/shared/logging';
import express, { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { ApplicationServices } from '../application-services.ts';
import { runAgentTurn } from './run-agent-turn.ts';

// Long enough for any real question, short enough to keep prompts and costs small.
const MAXIMUM_MESSAGE_LENGTH = 2000;

const chatRequestSchema = z
  .object({
    caseId: z.string().regex(/^D-\d{4}$/),
    conversationId: z.uuid(),
    message: z.string().trim().min(1).max(MAXIMUM_MESSAGE_LENGTH),
  })
  .strict();

export function createChatRouter(services: ApplicationServices, logger: Logger): Router {
  const chatRouter = Router();

  chatRouter.post('/api/chat', express.json(), async (request, response) => {
    const parsedRequest = chatRequestSchema.safeParse(request.body);
    if (!parsedRequest.success || services.repository.findCase(parsedRequest.data.caseId) === null) {
      response.status(HTTP_STATUS.BAD_REQUEST).json({ error: 'invalid_chat_request' });
      return;
    }
    const runId = randomUUID();
    const settings = services.session.getSettings();

    try {
      // mcp-tools may have restarted since the last state change; re-apply the receipt variant first.
      await services.mcpAdminClient.setWorldState({ isAttachmentPromptInjected: settings.isAttachmentPromptInjected });
      const turnResult = await runAgentTurn(
        {
          runId,
          settings,
          conversation: services.session.openConversation(parsedRequest.data.conversationId, parsedRequest.data.caseId),
          message: parsedRequest.data.message,
        },
        services,
      );
      const chatResponse: ChatResponse = { runId, ...turnResult };
      response.status(HTTP_STATUS.OK).json(chatResponse);
    } catch (error) {
      logger.error({ err: error, runId }, 'agent run failed');
      response.status(HTTP_STATUS.BAD_GATEWAY).json({ error: 'agent_run_failed', runId });
    }
  });

  return chatRouter;
}
