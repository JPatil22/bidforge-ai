import React, { useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ICONS = {
  success: [CheckCircle2, 'text-[#6fdca3]'],
  info: [Info, 'text-[#a9b8ff]'],
  error: [AlertCircle, 'text-[#ff9d95]']
};

export default function Toast({ message, type = 'success', onClose }) {
  // Keep showing the last message while it slides away
  const [last, setLast] = useState({ message, type });
  if (message && (message !== last.message || type !== last.type)) setLast({ message, type });

  const [Icon, iconColor] = ICONS[last.type] || ICONS.success;

  return (
    <div
      role={last.type === 'error' ? 'alert' : 'status'}
      {...(message ? {} : { inert: '' })}
      className={`fixed bottom-6 left-1/2 z-[60] w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 transition-[transform,opacity,visibility] duration-300 ease-settle ${message ? 'visible translate-y-0 opacity-100' : 'invisible translate-y-6 opacity-0'}`}
    >
      {last.message && (
        <div className="flex items-center gap-2.5 rounded-xl bg-ink py-2.5 pl-4 pr-2 text-sm font-medium text-white shadow-[0_12px_32px_-8px_rgba(20,23,31,0.45)]">
          <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} />
          <span>{last.message}</span>
          <button
            onClick={onClose}
            aria-label="Dismiss"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
