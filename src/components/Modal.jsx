import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { prefersReducedMotion } from '../services/motion';

const CLOSE_MS = 160;

// The browser's own <dialog> keeps focus inside, dims the page and closes on Esc.
// Render it only while it should be open. Children can be a function, which is given
// a close() that plays the closing animation.
export default function Modal({ title, subtitle, onClose, children }) {
  const ref = useRef(null);
  const timer = useRef(null);
  const [isClosing, setIsClosing] = useState(false);
  const titleId = useId();

  // A layout effect cleans up before the dialog leaves the page, which returning focus needs
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => {
      clearTimeout(timer.current);
      dialog.close(); // gives focus back to the button that opened it
    };
  }, []);

  const close = () => {
    if (prefersReducedMotion()) return onClose();
    setIsClosing(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(onClose, CLOSE_MS);
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      data-closing={isClosing || undefined}
      onCancel={(e) => { e.preventDefault(); close(); }}
      className="modal m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl bg-white p-6 text-ink shadow-[0_24px_64px_-16px_rgba(20,23,31,0.35)]"
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 id={titleId} className="text-lg font-bold tracking-tight">{title}</h2>
          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        </div>
        <button
          onClick={close}
          aria-label="Close"
          className="-mr-2 -mt-1 rounded-lg p-2 text-muted transition-colors hover:bg-surface hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {typeof children === 'function' ? children(close) : children}
    </dialog>
  );
}
