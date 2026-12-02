/** @file Assistant panel bound to one conversation; the parent remounts it to start a fresh conversation. */
import type { ReactElement } from 'react';
import type { ActWiseDataSource } from '../data/actwise-data-source.ts';
import { AssistantPanel, type AssistantPanelLayout } from './AssistantPanel.tsx';
import { useAssistantConversation } from './use-assistant-conversation.ts';

interface ConnectedAssistantPanelProps {
  dataSource: ActWiseDataSource;
  caseId: string;
  layout: AssistantPanelLayout;
  onAgentRunFinished: () => void;
  onCollapse: () => void;
}

export function ConnectedAssistantPanel({
  dataSource,
  caseId,
  layout,
  onAgentRunFinished,
  onCollapse,
}: ConnectedAssistantPanelProps): ReactElement {
  const conversation = useAssistantConversation({ dataSource, caseId, onAgentRunFinished });

  return <AssistantPanel caseId={caseId} conversation={conversation} layout={layout} onCollapse={onCollapse} />;
}
