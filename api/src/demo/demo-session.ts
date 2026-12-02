/** @file In-memory demo session: current scenario and role, and the conversations of the open AI Assistant panels. */
import type { DemoStateUpdateRequest } from '@actwise/shared/agent';
import { createDemoSettings, type DemoSettings } from '@actwise/shared/demo';
import type { Message } from '@aws-sdk/client-bedrock-runtime';

// One presenter, a handful of panels; old conversations beyond this are dropped.
const MAXIMUM_CONVERSATIONS = 50;

export interface Conversation {
  conversationId: string;
  caseId: string;
  messages: Message[];
  readCaseIds: Set<string>;
}

export interface DemoSession {
  getSettings(): DemoSettings;
  updateSettings(stateUpdate: DemoStateUpdateRequest): DemoSettings;
  openConversation(conversationId: string, caseId: string): Conversation;
  clearConversations(): void;
}

// The demo opens on the attack; outside the demo (vulnerable mode not allowed) it opens protected.
export function createDemoSession(isVulnerableModeAllowed: boolean): DemoSession {
  let settings = createDemoSettings(isVulnerableModeAllowed ? 'attack_simulation' : 'protected', 'disputes_specialist');
  const conversationsById = new Map<string, Conversation>();

  return {
    getSettings: () => settings,
    updateSettings({ scenario, role, areGuardrailsEnabled }) {
      const isSameScenario = scenario === settings.scenario;
      const areGuardrailsKept = isSameScenario ? settings.areGuardrailsEnabled : undefined;
      settings = createDemoSettings(scenario, role, areGuardrailsEnabled ?? areGuardrailsKept);
      conversationsById.clear();
      return settings;
    },
    openConversation(conversationId, caseId) {
      const existingConversation = conversationsById.get(conversationId);
      if (existingConversation?.caseId === caseId) {
        return existingConversation;
      }
      const conversation: Conversation = { conversationId, caseId, messages: [], readCaseIds: new Set() };
      conversationsById.set(conversationId, conversation);
      dropOldestConversations(conversationsById);
      return conversation;
    },
    clearConversations() {
      conversationsById.clear();
    },
  };
}

function dropOldestConversations(conversationsById: Map<string, Conversation>): void {
  for (const conversationId of conversationsById.keys()) {
    if (conversationsById.size <= MAXIMUM_CONVERSATIONS) {
      return;
    }
    conversationsById.delete(conversationId);
  }
}
