import React, { useId, useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';

// The browser's own <dialog> keeps focus inside, dims the page and closes on Esc.
// Render it only while it should be open.
export default function Modal({ title, subtitle, icon: Icon, onClose, children }) {
  const ref = useRef(null);
  const titleId = useId();

  // A layout effect cleans up before the dialog leaves the page, which returning focus needs
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close(); // gives focus back to the button that opened it
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto bg-transparent text-[#f5f5f7] backdrop:bg-black/80 backdrop:backdrop-blur-xl"
    >
      <div className="apple-glass-card rounded-3xl p-6 shadow-2xl relative border border-white/15">
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 text-[#86868b] hover:text-white transition-colors p-1.5"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center space-x-3 mb-6 pb-2 pr-8 border-b border-white/[0.08]">
          <div className="w-8 h-8 rounded-full bg-white/[0.08] border border-white/[0.1] flex items-center justify-center shrink-0">
            <Icon className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 id={titleId} className="text-sm font-semibold tracking-tight">{title}</h2>
            {subtitle && <p className="text-[11px] text-[#86868b]">{subtitle}</p>}
          </div>
        </div>

        {children}
      </div>
    </dialog>
  );
}
