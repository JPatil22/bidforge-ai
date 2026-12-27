import React from 'react';
import { ArrowRight, Settings, Zap } from 'lucide-react';
import Segmented from './Segmented';

const PROVIDER_LABELS = {
  builtin: 'Demo mode',
  anthropic: 'Claude',
  openai: 'OpenAI',
  gemini: 'Gemini'
};

const TABS = [
  { value: 'job', label: <>Job<span className="hidden sm:inline"> scanner</span></> },
  { value: 'proposal', label: 'Proposal' },
  { value: 'portfolio', label: 'Portfolio' }
];

export default function Navbar({ currentView, setCurrentView, activeTab, setActiveTab, onLaunchApp, onOpenSettings, provider }) {
  const isApp = currentView === 'app';

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <button onClick={() => setCurrentView('landing')} aria-label="BidForge home" className="group flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent transition-transform duration-300 ease-settle group-hover:-rotate-6 group-hover:scale-105">
            <Zap className="h-4 w-4 fill-white text-white" />
          </span>
          <span className={`text-base font-bold tracking-tight ${isApp ? 'hidden md:inline' : ''}`}>BidForge</span>
        </button>

        {isApp ? (
          <nav aria-label="Studio">
            <Segmented label="Studio screens" options={TABS} value={activeTab} onChange={setActiveTab} />
          </nav>
        ) : (
          <nav aria-label="Main" className="hidden items-center gap-7 text-sm font-medium text-muted md:flex">
            <button onClick={() => onLaunchApp('job')} className="transition-colors hover:text-ink">Job scanner</button>
            <button onClick={() => onLaunchApp('portfolio')} className="transition-colors hover:text-ink">Portfolio</button>
          </nav>
        )}

        {isApp ? (
          <button
            onClick={onOpenSettings}
            aria-label="Settings"
            title="Choose the AI provider and tone"
            className="group flex items-center gap-2 rounded-lg p-2 text-[13px] font-medium text-muted transition-colors hover:bg-surface hover:text-ink"
          >
            <span className="hidden items-center gap-2 sm:flex">
              <span className={`h-2 w-2 rounded-full transition-colors ${!provider || provider === 'builtin' ? 'bg-[#e0a100]' : 'bg-[#19a866]'}`} />
              {PROVIDER_LABELS[provider] || PROVIDER_LABELS.builtin}
            </span>
            <Settings className="h-[18px] w-[18px] transition-transform duration-500 ease-settle group-hover:rotate-90" />
          </button>
        ) : (
          <button onClick={() => onLaunchApp('job')} className="btn btn-primary group px-4 py-2">
            Open the studio
            <ArrowRight className="h-4 w-4 transition-transform duration-200 ease-settle group-hover:translate-x-0.5" />
          </button>
        )}
      </div>
    </header>
  );
}
