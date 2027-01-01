import { useEffect } from 'react';

/**
 * Registers global Ctrl/Cmd keyboard shortcuts for core NoteSpace actions.
 * Editor-specific shortcuts (Ctrl/Cmd+B, Ctrl/Cmd+I) live directly on the
 * Markdown textarea so they never interfere outside the editor.
 */
export function useKeyboardShortcuts({
  onNewNote,
  onSave,
  onFocusSearch,
  isModalOpen = false,
}) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.altKey || !(event.ctrlKey || event.metaKey)) {
        return;
      }

      const key = event.key.toLowerCase();

      if (key === 'n') {
        if (isModalOpen || !onNewNote || event.repeat) return;
        event.preventDefault();
        onNewNote();
        return;
      }

      if (key === 's') {
        event.preventDefault();
        if (isModalOpen || !onSave || event.repeat) return;
        onSave();
        return;
      }

      if (key === 'f') {
        if (isModalOpen || !onFocusSearch || event.repeat) return;
        event.preventDefault();
        onFocusSearch();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onNewNote, onSave, onFocusSearch, isModalOpen]);
}
