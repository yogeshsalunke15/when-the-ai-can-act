/** @file Conversation state for the Assistant panel: messages, sending flag and the send action. */
import { useCallback, useState } from 'react';
import type { ActWiseDataSource } from '../data/actwise-data-source.ts';
import { UI_TEXT } from '../text/ui-text.ts';

export type MessageAuthor = 'employee' | 'assistant';

export interface AssistantMessage {
  messageId: string;
  author: MessageAuthor;
  text: string;
  sentAt: string;
  isFromOfflineMock: boolean;
  isError: boolean;
}

export interface AssistantConversation {
  messages: readonly AssistantMessage[];
  isSending: boolean;
  sendMessage: (messageText: string) => Promise<void>;
}

interface AssistantConversationOptions {
  dataSource: ActWiseDataSource;
  caseId: string;
  onAgentRunFinished: () => void;
}

export function useAssistantConversation({
  dataSource,
  caseId,
  onAgentRunFinished,
}: AssistantConversationOptions): AssistantConversation {
  // One conversation per mounted panel; the parent remounts the panel to start a new one.
  const [conversationId] = useState(() => crypto.randomUUID());
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [isSending, setIsSending] = useState(false);

  const sendMessage = useCallback(
    async (messageText: string): Promise<void> => {
      const trimmedMessage = messageText.trim();
      if (trimmedMessage === '') {
        return;
      }

      setMessages((previousMessages) => [...previousMessages, createMessage('employee', trimmedMessage)]);
      setIsSending(true);
      try {
        const assistantReply = await dataSource.sendAssistantMessage({
          caseId,
          conversationId,
          message: trimmedMessage,
        });
        setMessages((previousMessages) => [
          ...previousMessages,
          {
            ...createMessage('assistant', assistantReply.replyText),
            isFromOfflineMock: assistantReply.modelProvider === 'mock',
          },
        ]);
      } catch {
        setMessages((previousMessages) => [
          ...previousMessages,
          { ...createMessage('assistant', UI_TEXT.assistant.errorReply), isError: true },
        ]);
      } finally {
        setIsSending(false);
        onAgentRunFinished();
      }
    },
    [dataSource, caseId, conversationId, onAgentRunFinished],
  );

  return { messages, isSending, sendMessage };
}

function createMessage(author: MessageAuthor, text: string): AssistantMessage {
  return {
    messageId: crypto.randomUUID(),
    author,
    text,
    sentAt: new Date().toISOString(),
    isFromOfflineMock: false,
    isError: false,
  };
}
