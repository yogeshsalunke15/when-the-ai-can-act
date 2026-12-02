/** @file Collects the events of one agent run in order, for the chat response and the tests. */
import type { AgentEvent, AgentEventType, PolicyOutcome } from '@actwise/shared/agent';
import { randomUUID } from 'node:crypto';

export interface AgentEventDetails {
  toolName?: string;
  policyOutcome?: PolicyOutcome;
  ruleId?: string;
}

export interface AgentEventRecorder {
  addEvent(type: AgentEventType, summary: string, details?: AgentEventDetails): void;
  listEvents(): AgentEvent[];
}

export function createAgentEventRecorder(runId: string): AgentEventRecorder {
  const events: AgentEvent[] = [];

  return {
    addEvent(type, summary, details = {}) {
      events.push({
        eventId: randomUUID(),
        runId,
        occurredAt: new Date().toISOString(),
        type,
        summary,
        toolName: details.toolName ?? null,
        policyOutcome: details.policyOutcome ?? null,
        ruleId: details.ruleId ?? null,
      });
    },
    listEvents: () => [...events],
  };
}
