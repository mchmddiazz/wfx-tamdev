export interface TextareaKeyEvent {
  key: string;
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  stopPropagation: () => void;
}

/**
 * Stops Enter and Shift+Enter keydown events from bubbling to parent handlers
 * (e.g. accordion/form shortcuts) while preserving native textarea newline insertion.
 */
export function handleTextareaNewlineKeyDown(e: TextareaKeyEvent): void {
  if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.stopPropagation();
  }
}
