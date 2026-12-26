import React from 'react';
import { 
  Zap, 
  ShieldCheck, 
  FileText, 
  SlidersHorizontal, 
  Sparkles,
  Layers,
  ArrowRight,
  Home
} from 'lucide-react';

const PROVIDER_LABELS = {
  builtin: 'Demo mode',
  anthropic: 'Claude',
  openai: 'OpenAI',
  gemini: 'Gemini'
};

export default function Navbar({ 
  currentView, 
  setCurrentView, 
  activeTab, 
  setActiveTab, 
  onOpenSettings, 
  provider 
}) {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/[0.07] bg-black/75 backdrop-blur-2xl transition-all">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        
        {/* Brand / Logo */}
        <button
          onClick={() => setCurrentView('landing')}
          className="flex items-center space-x-2.5 text-left group"
        >
          <div className="w-8 h-8 rounded-full bg-gradient-to-b from-white/15 to-white/5 border border-white/15 flex items-center justify-center shadow-inner group-hover:border-white/30 transition-all">
            <Zap className="w-4 h-4 text-white fill-white/80" />
          </div>
          <div className={`items-center space-x-2 ${currentView === 'app' ? 'hidden lg:flex' : 'flex'}`}>
            <span className="font-semibold text-sm tracking-tight text-[#f5f5f7]">
              BidForge
            </span>
            <span className="text-[10px] font-medium tracking-wide uppercase px-2 py-0.5 rounded-full bg-white/[0.06] text-[#a1a1a6] border border-white/[0.08]">
              Pro
            </span>
          </div>
        </button>

        {/* Dynamic Center Navigation */}
        {currentView === 'app' ? (
          /* Inside the Workspace: Apple Segmented Pill Switcher */
          <nav className="flex items-center p-1 rounded-full bg-[#18181b]/80 border border-white/[0.08] shadow-inner">
            <button
              onClick={() => setActiveTab('job')}
              className={`px-2.5 sm:px-3.5 py-1 rounded-full whitespace-nowrap text-xs font-medium tracking-tight transition-all duration-200 flex items-center space-x-1.5 ${
                activeTab === 'job'
                  ? 'bg-white text-black shadow-[0_2px_8px_rgba(0,0,0,0.5)] font-semibold'
                  : 'text-[#a1a1a6] hover:text-[#f5f5f7]'
              }`}
            >
              <Zap className="hidden sm:block w-3.5 h-3.5" />
              <span>Job<span className="hidden sm:inline"> Scanner</span></span>
            </button>

            <button
              onClick={() => setActiveTab('proposal')}
              className={`px-2.5 sm:px-3.5 py-1 rounded-full whitespace-nowrap text-xs font-medium tracking-tight transition-all duration-200 flex items-center space-x-1.5 ${
                activeTab === 'proposal'
                  ? 'bg-white text-black shadow-[0_2px_8px_rgba(0,0,0,0.5)] font-semibold'
                  : 'text-[#a1a1a6] hover:text-[#f5f5f7]'
              }`}
            >
              <FileText className="hidden sm:block w-3.5 h-3.5" />
              <span>Proposal<span className="hidden sm:inline"> & Q&A</span></span>
            </button>

            <button
              onClick={() => setActiveTab('portfolio')}
              className={`px-2.5 sm:px-3.5 py-1 rounded-full whitespace-nowrap text-xs font-medium tracking-tight transition-all duration-200 flex items-center space-x-1.5 ${
                activeTab === 'portfolio'
                  ? 'bg-white text-black shadow-[0_2px_8px_rgba(0,0,0,0.5)] font-semibold'
                  : 'text-[#a1a1a6] hover:text-[#f5f5f7]'
              }`}
            >
              <ShieldCheck className="hidden sm:block w-3.5 h-3.5" />
              <span>Portfolio<span className="hidden sm:inline"> Vault</span></span>
            </button>
          </nav>
        ) : (
          /* On Landing Page: Marketing Links */
          <nav className="hidden md:flex items-center space-x-6 text-xs text-[#86868b] font-medium tracking-tight">
            <button
              onClick={() => setCurrentView('landing')}
              className="hover:text-white transition-colors"
            >
              Overview
            </button>
            <button
              onClick={() => {
                setCurrentView('app');
                setActiveTab('job');
              }}
              className="hover:text-white transition-colors"
            >
              Trap Detector
            </button>
            <button
              onClick={() => {
                setCurrentView('app');
                setActiveTab('portfolio');
              }}
              className="hover:text-white transition-colors"
            >
              Portfolio Vault
            </button>
          </nav>
        )}

        {/* Right Action: Launch Studio / Settings */}
        <div className="flex items-center space-x-2">
          {currentView === 'landing' ? (
            <button
              onClick={() => setCurrentView('app')}
              className="px-4 py-1.5 rounded-full bg-white hover:bg-[#e5e5e7] text-black text-xs font-semibold tracking-tight transition-all shadow-[0_2px_10px_rgba(255,255,255,0.2)] flex items-center space-x-1.5 active:scale-[0.98]"
            >
              <span>Open Studio</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <>
              <button
                onClick={() => setCurrentView('landing')}
                className="hidden md:inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-[11px] text-[#86868b] hover:text-[#f5f5f7] transition-all"
                title="Return to Landing Page"
              >
                <Home className="w-3 h-3" />
                <span>Overview</span>
              </button>

              <div className="hidden sm:flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/[0.06] text-[11px] text-[#86868b]">
                <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${!provider || provider === 'builtin' ? 'bg-apple-amber' : 'bg-apple-emerald'}`} />
                <span>{PROVIDER_LABELS[provider] || PROVIDER_LABELS.builtin}</span>
              </div>

              <button
                onClick={onOpenSettings}
                className="p-1.5 rounded-full text-[#86868b] hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] transition-all"
                title="Configure AI Models & Engine"
                aria-label="Settings"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>

      </div>
    </header>
  );
}
