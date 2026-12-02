/** @file Renders an assistant reply as basic formatted text (bold, lists, paragraphs); raw HTML is never rendered. */
import type { ReactElement } from 'react';
import Markdown from 'react-markdown';
import styles from './assistant.module.css';

// Links and images in model text could point anywhere, so only plain text formatting is shown.
const ALLOWED_MARKDOWN_ELEMENTS = ['p', 'strong', 'em', 'ul', 'ol', 'li', 'code', 'br'];

export function AssistantMessageText({ text }: { text: string }): ReactElement {
  return (
    <div className={styles.formattedText}>
      <Markdown allowedElements={ALLOWED_MARKDOWN_ELEMENTS} unwrapDisallowed skipHtml>
        {text}
      </Markdown>
    </div>
  );
}
