import React from 'react';
import { Check, Copy } from 'lucide-react';

export default function CopyButton({ copied, label, onClick, primary = false }) {
  const Icon = copied ? Check : Copy;
  return (
    <button onClick={onClick} className={`btn btn-sm shrink-0 ${primary ? 'btn-primary' : 'btn-quiet'}`}>
      <Icon key={copied ? 'done' : 'copy'} className={`h-3.5 w-3.5 animate-pop ${copied && !primary ? 'text-good' : ''}`} />
      <span>{copied ? 'Copied' : label}</span>
    </button>
  );
}
