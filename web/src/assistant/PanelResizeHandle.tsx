/** @file Drag handle on the left edge of the AI Assistant panel; also works with the arrow keys and double-click. */
import { useRef, type KeyboardEvent, type PointerEvent, type ReactElement } from 'react';
import { UI_TEXT } from '../text/ui-text.ts';
import {
  ASSISTANT_WIDTH_KEYBOARD_STEP_PIXELS,
  DEFAULT_ASSISTANT_WIDTH_PIXELS,
  clampAssistantWidth,
} from './assistant-panel-width.ts';
import styles from './assistant.module.css';

interface DragStart {
  pointerPositionPixels: number;
  widthPixels: number;
}

interface PanelResizeHandleProps {
  widthPixels: number;
  onWidthChange: (widthPixels: number) => void;
}

export function PanelResizeHandle({ widthPixels, onWidthChange }: PanelResizeHandleProps): ReactElement {
  const dragStartRef = useRef<DragStart | null>(null);

  function changeWidth(requestedWidthPixels: number): void {
    onWidthChange(clampAssistantWidth(requestedWidthPixels, window.innerWidth));
  }

  function startDrag(pointerEvent: PointerEvent<HTMLDivElement>): void {
    pointerEvent.preventDefault();
    pointerEvent.currentTarget.setPointerCapture(pointerEvent.pointerId);
    dragStartRef.current = { pointerPositionPixels: pointerEvent.clientX, widthPixels };
  }

  function continueDrag(pointerEvent: PointerEvent<HTMLDivElement>): void {
    const dragStart = dragStartRef.current;
    if (dragStart === null) {
      return;
    }
    // The handle sits on the left edge: moving left makes the panel wider.
    changeWidth(dragStart.widthPixels + dragStart.pointerPositionPixels - pointerEvent.clientX);
  }

  function endDrag(): void {
    dragStartRef.current = null;
  }

  function handleKeyDown(keyboardEvent: KeyboardEvent<HTMLDivElement>): void {
    if (keyboardEvent.key === 'ArrowLeft') {
      keyboardEvent.preventDefault();
      changeWidth(widthPixels + ASSISTANT_WIDTH_KEYBOARD_STEP_PIXELS);
    }
    if (keyboardEvent.key === 'ArrowRight') {
      keyboardEvent.preventDefault();
      changeWidth(widthPixels - ASSISTANT_WIDTH_KEYBOARD_STEP_PIXELS);
    }
  }

  return (
    <div
      className={styles.resizeHandle}
      role="separator"
      aria-orientation="vertical"
      aria-label={UI_TEXT.assistant.resize}
      aria-valuenow={widthPixels}
      title={UI_TEXT.assistant.resize}
      tabIndex={0}
      onPointerDown={startDrag}
      onPointerMove={continueDrag}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onDoubleClick={() => {
        changeWidth(DEFAULT_ASSISTANT_WIDTH_PIXELS);
      }}
      onKeyDown={handleKeyDown}
    />
  );
}
