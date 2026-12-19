import { useEffect, useId, useRef } from 'react';

interface ModalEntry {
  id: string;
  close: () => void;
}

// A small stack so that Escape only closes the top-most modal when several are open.
const modalStack: ModalEntry[] = [];
let keyListenerAttached = false;
let savedBodyOverflow: string | null = null;

function handleGlobalKeyDown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return;
  const top = modalStack[modalStack.length - 1];
  if (!top) return;
  event.preventDefault();
  event.stopPropagation();
  top.close();
}

function attachKeyListener() {
  if (keyListenerAttached || typeof window === 'undefined') return;
  window.addEventListener('keydown', handleGlobalKeyDown);
  keyListenerAttached = true;
}

/** Locks body scroll and closes on Escape while a modal is mounted. */
export function useModalBehavior(onClose: () => void): void {
  const id = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (modalStack.length === 0) {
      savedBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    const entry: ModalEntry = { id, close: () => onCloseRef.current() };
    modalStack.push(entry);
    attachKeyListener();
    return () => {
      const index = modalStack.findIndex((m) => m.id === id);
      if (index >= 0) modalStack.splice(index, 1);
      if (modalStack.length === 0) {
        window.removeEventListener('keydown', handleGlobalKeyDown);
        keyListenerAttached = false;
        document.body.style.overflow = savedBodyOverflow ?? '';
        savedBodyOverflow = null;
      }
    };
  }, [id]);
}
