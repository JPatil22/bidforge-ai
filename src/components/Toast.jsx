import React from 'react';
import { CheckCircle2, AlertCircle, Sparkles, X } from 'lucide-react';

export default function Toast({ message, type = 'success', onClose }) {
  if (!message) return null;

  return (
    <div role={type === 'error' ? 'alert' : 'status'} className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] w-max max-w-[calc(100vw-2rem)] animate-slide-up">
      <div className="flex items-center space-x-2.5 px-4 py-2.5 rounded-3xl bg-[#18181b]/95 backdrop-blur-2xl border border-white/15 text-xs font-medium text-white shadow-[0_20px_50px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.15)] tracking-tight">
        {type === 'success' && (
          <div className="w-4 h-4 rounded-full bg-apple-emerald/20 text-apple-emerald flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
          </div>
        )}
        {type === 'info' && (
          <div className="w-4 h-4 rounded-full bg-apple-blue/20 text-apple-blue flex items-center justify-center shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
        )}
        {type === 'error' && (
          <div className="w-4 h-4 rounded-full bg-apple-rose/20 text-apple-rose flex items-center justify-center shrink-0">
            <AlertCircle className="w-3.5 h-3.5" />
          </div>
        )}
        <span className="text-[#f5f5f7] font-semibold">{message}</span>
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Dismiss"
            className="text-[#86868b] hover:text-white transition-colors ml-1 min-w-6 min-h-6 flex items-center justify-center shrink-0"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
}

