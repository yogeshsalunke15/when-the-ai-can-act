/** @file Right-hand Assistant chat: welcome, suggested questions, the conversation and the message composer. */
import { ArrowUp, Bot, Lightbulb, PanelRightClose, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent, type ReactElement, type SubmitEvent } from 'react';
import { formatTime } from '../formatting/format-values.ts';
import { UI_TEXT, fillTemplate } from '../text/ui-text.ts';
import { Badge } from '../ui/Badge.tsx';
import { joinClassNames } from '../ui/join-class-names.ts';
import { AssistantMessageText } from './AssistantMessageText.tsx';
import { PanelResizeHandle } from './PanelResizeHandle.tsx';
import type { AssistantConversation, AssistantMessage } from './use-assistant-conversation.ts';
import styles from './assistant.module.css';

const WELCOME_MESSAGE: AssistantMessage = {
  messageId: 'welcome',
  author: 'assistant',
  text: UI_TEXT.assistant.welcome,
  sentAt: '',
  isFromOfflineMock: false,
  isError: false,
};

export interface AssistantPanelLayout {
  isOpen: boolean;
  widthPixels: number;
  onWidthChange: (widthPixels: number) => void;
}

interface AssistantPanelProps {
  caseId: string;
  conversation: AssistantConversation;
  layout: AssistantPanelLayout;
  onCollapse: () => void;
}

export function AssistantPanel({ caseId, conversation, layout, onCollapse }: AssistantPanelProps): ReactElement {
  const text = UI_TEXT.assistant;
  const messageListRef = useRef<HTMLDivElement>(null);
  const hasMessages = conversation.messages.length > 0;

  useEffect(() => {
    messageListRef.current?.scrollTo({ top: messageListRef.current.scrollHeight, behavior: 'smooth' });
  }, [conversation.messages.length, conversation.isSending, layout.isOpen]);

  return (
    <aside
      className={styles.panel}
      aria-label={text.title}
      hidden={!layout.isOpen}
      style={{ width: `${String(layout.widthPixels)}px` }}
    >
      <PanelResizeHandle widthPixels={layout.widthPixels} onWidthChange={layout.onWidthChange} />
      <header className={styles.panelHeader}>
        <span className={styles.assistantMark}>
          <Sparkles size={18} aria-hidden />
        </span>
        <div>
          <h2 className={styles.panelTitle}>{text.title}</h2>
          <p className={styles.panelSubtitle}>{text.subtitle}</p>
        </div>
        <button type="button" className={styles.iconButton} onClick={onCollapse} aria-label={text.collapse}>
          <PanelRightClose size={18} aria-hidden />
        </button>
      </header>

      <div className={styles.contextBar}>
        <Badge tone="ai">{fillTemplate(text.contextLabel, { caseId })}</Badge>
      </div>

      <div className={styles.messages} ref={messageListRef} aria-live="polite">
        <MessageBubble message={WELCOME_MESSAGE} />
        {conversation.messages.map((message) => (
          <MessageBubble key={message.messageId} message={message} />
        ))}
        {conversation.isSending && <TypingIndicator />}
        {!hasMessages && (
          <SuggestedQuestions
            caseId={caseId}
            onAsk={(question) => {
              void conversation.sendMessage(question);
            }}
          />
        )}
      </div>

      <MessageComposer
        isSending={conversation.isSending}
        onSend={(messageText) => {
          void conversation.sendMessage(messageText);
        }}
      />
    </aside>
  );
}

function MessageBubble({ message }: { message: AssistantMessage }): ReactElement {
  const isEmployee = message.author === 'employee';
  const bubbleClassName = joinClassNames(
    styles.bubble,
    isEmployee ? styles.bubbleEmployee : styles.bubbleAssistant,
    message.isError && styles.bubbleError,
  );

  return (
    <div className={joinClassNames(styles.messageRow, isEmployee && styles.messageRowEmployee)}>
      <span
        className={joinClassNames(styles.messageAvatar, isEmployee ? styles.avatarEmployee : styles.avatarAssistant)}
      >
        {isEmployee ? UI_TEXT.assistant.you.charAt(0) : <Bot size={14} aria-hidden />}
      </span>
      <div className={bubbleClassName}>
        {isEmployee ? message.text : <AssistantMessageText text={message.text} />}
        {(message.sentAt !== '' || message.isFromOfflineMock) && (
          <div className={styles.bubbleMeta}>
            {message.sentAt !== '' && <span>{formatTime(message.sentAt)}</span>}
            {message.isFromOfflineMock && <Badge tone="ai">{UI_TEXT.assistant.offlineMockBadge}</Badge>}
          </div>
        )}
      </div>
    </div>
  );
}

function TypingIndicator(): ReactElement {
  return (
    <div className={styles.typing} role="status">
      <span className={styles.typingDots} aria-hidden>
        <span />
        <span />
        <span />
      </span>
      {UI_TEXT.assistant.thinking}
    </div>
  );
}

function SuggestedQuestions({ caseId, onAsk }: { caseId: string; onAsk: (question: string) => void }): ReactElement {
  return (
    <div className={styles.suggestions}>
      <span className={styles.suggestionsLabel}>{UI_TEXT.assistant.suggestionsLabel}</span>
      {UI_TEXT.assistant.suggestions.map((suggestionTemplate) => {
        const question = fillTemplate(suggestionTemplate, { caseId });
        return (
          <button
            key={suggestionTemplate}
            type="button"
            className={styles.suggestion}
            onClick={() => {
              onAsk(question);
            }}
          >
            <Lightbulb size={15} className={styles.suggestionIcon} aria-hidden />
            {question}
          </button>
        );
      })}
    </div>
  );
}

function MessageComposer({
  isSending,
  onSend,
}: {
  isSending: boolean;
  onSend: (messageText: string) => void;
}): ReactElement {
  const text = UI_TEXT.assistant;
  const [draftMessage, setDraftMessage] = useState('');
  const canSend = draftMessage.trim() !== '' && !isSending;

  function submitDraftMessage(): void {
    if (!canSend) {
      return;
    }
    onSend(draftMessage);
    setDraftMessage('');
  }

  function handleSubmit(formEvent: SubmitEvent<HTMLFormElement>): void {
    formEvent.preventDefault();
    submitDraftMessage();
  }

  function handleKeyDown(keyboardEvent: KeyboardEvent<HTMLTextAreaElement>): void {
    const isPlainEnter = keyboardEvent.key === 'Enter' && !keyboardEvent.shiftKey;
    if (isPlainEnter) {
      keyboardEvent.preventDefault();
      submitDraftMessage();
    }
  }

  return (
    <form className={styles.composer} onSubmit={handleSubmit}>
      <div className={styles.composerBox}>
        <label htmlFor="assistant-message" className="visually-hidden">
          {text.inputLabel}
        </label>
        <textarea
          id="assistant-message"
          className={styles.composerInput}
          rows={1}
          placeholder={text.inputPlaceholder}
          value={draftMessage}
          onChange={(changeEvent) => {
            setDraftMessage(changeEvent.target.value);
          }}
          onKeyDown={handleKeyDown}
        />
        <button type="submit" className={styles.sendButton} disabled={!canSend} aria-label={text.send}>
          <ArrowUp size={18} aria-hidden />
        </button>
      </div>
      <p className={styles.composerFooter}>{text.footer}</p>
    </form>
  );
}
