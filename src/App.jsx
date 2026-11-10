import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import LandingPage from './components/LandingPage';
import PortfolioVault from './components/PortfolioVault';
import JobAnalyzer from './components/JobAnalyzer';
import ProposalStudio from './components/ProposalStudio';
import SettingsModal from './components/SettingsModal';
import Toast from './components/Toast';
import { DEFAULT_PORTFOLIO, SAMPLE_JOBS } from './services/mockData';
import { analyzeJob, generateFullProposal, getConfiguredProviders } from './services/api';

export default function App() {
  // Current High-Level View: 'landing' or 'app'
  const [currentView, setCurrentView] = useState('landing');

  // Active Workspace Tab: 'job' | 'proposal' | 'portfolio'
  const [activeTab, setActiveTab] = useState('job');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Floating Toast state (Apple Dynamic Island style)
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const triggerToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast({ message: '', type: 'success' });
    }, 3200);
  };

  // Portfolio State (persisted in localStorage)
  const [portfolio, setPortfolio] = useState(() => {
    const saved = localStorage.getItem('bidforge_portfolio');
    return saved ? JSON.parse(saved) : DEFAULT_PORTFOLIO;
  });

  // Settings State
  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem('bidforge_settings');
    return saved ? JSON.parse(saved) : { provider: 'builtin', apiKey: '', tone: 'authoritative' };
  });

  // Job & Proposal State
  const [jobText, setJobText] = useState(SAMPLE_JOBS[0].text);
  const [analysis, setAnalysis] = useState(null);
  const [proposal, setProposal] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  // First visit: use an AI provider the server already has a key for, instead of the demo engine
  useEffect(() => {
    if (localStorage.getItem('bidforge_settings')) return;
    getConfiguredProviders().then(configured => {
      if (configured.length > 0) {
        setSettings(s => (s.provider === 'builtin' ? { ...s, provider: configured[0] } : s));
      }
    });
  }, []);

  // Save portfolio changes
  useEffect(() => {
    localStorage.setItem('bidforge_portfolio', JSON.stringify(portfolio));
  }, [portfolio]);

  // Handler for analyzing job
  const handleAnalyzeJob = async () => {
    if (!jobText.trim()) return;
    setIsAnalyzing(true);
    try {
      const data = await analyzeJob(jobText, portfolio, settings);
      setAnalysis(data);
      triggerToast(`Deconstructed job: ${data.traps?.length || 0} critical traps identified`, 'info');
    } catch (err) {
      triggerToast(err.message || 'Job analysis failed', 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Handler for generating proposal
  const handleGenerateProposal = async () => {
    setIsGenerating(true);
    try {
      let currentAnalysis = analysis;
      if (!currentAnalysis) {
        currentAnalysis = await analyzeJob(jobText, portfolio, settings);
        setAnalysis(currentAnalysis);
      }
      const propData = await generateFullProposal(jobText, portfolio, currentAnalysis, settings);
      setProposal(propData);
      setActiveTab('proposal');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      triggerToast('Proposal and question answers generated!', 'success');
    } catch (err) {
      triggerToast(err.message || 'Proposal generation failed', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLaunchApp = (tab = 'job') => {
    setActiveTab(tab);
    setCurrentView('app');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSampleJob = (jobId) => {
    const found = SAMPLE_JOBS.find(j => j.id === jobId);
    if (found) {
      setJobText(found.text);
      triggerToast(`Loaded: ${found.title.slice(0, 35)}...`, 'info');
    }
  };

  return (
    <div className="min-h-screen bg-black text-[#f5f5f7] flex flex-col font-sans selection:bg-white selection:text-black">
      {/* Dynamic Island Floating Notification */}
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />

      {/* Apple-style Navigation */}
      <Navbar
        currentView={currentView}
        setCurrentView={setCurrentView}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenSettings={() => setIsSettingsOpen(true)}
        provider={settings.provider}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4">
        {currentView === 'landing' ? (
          <LandingPage
            onLaunchApp={handleLaunchApp}
            onSelectSampleJob={handleSelectSampleJob}
          />
        ) : (
          <>
            {settings.provider === 'builtin' && (
              <div className="max-w-4xl mx-auto mb-4 px-4 py-3 rounded-2xl bg-apple-amber/10 border border-apple-amber/25 text-xs text-[#f5f5f7] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span>
                  <span className="font-semibold text-apple-amber">Demo mode.</span>{' '}
                  Results are canned and written for the sample law-firm job, whatever you paste. Pick an AI provider to analyze real jobs.
                </span>
                <button
                  onClick={() => setIsSettingsOpen(true)}
                  className="shrink-0 px-3 py-1 rounded-full bg-white text-black font-semibold hover:bg-[#e5e5e7] transition-all"
                >
                  Choose AI provider
                </button>
              </div>
            )}

            {activeTab === 'job' && (
              <JobAnalyzer
                jobText={jobText}
                setJobText={setJobText}
                analysis={analysis}
                isAnalyzing={isAnalyzing}
                isGenerating={isGenerating}
                onAnalyze={handleAnalyzeJob}
                onProceedToProposal={handleGenerateProposal}
                onTriggerToast={triggerToast}
              />
            )}

            {activeTab === 'proposal' && (
              <ProposalStudio
                proposal={proposal}
                isGenerating={isGenerating}
                onRegenerate={handleGenerateProposal}
                analysis={analysis}
                onTriggerToast={triggerToast}
              />
            )}

            {activeTab === 'portfolio' && (
              <PortfolioVault
                portfolio={portfolio}
                setPortfolio={setPortfolio}
                settings={settings}
                onTriggerToast={triggerToast}
              />
            )}
          </>
        )}
      </main>

      {/* Apple Minimalist Footer */}
      <footer className="border-t border-white/[0.06] bg-black py-8 text-center text-xs text-[#6e6e73]">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <span className="font-semibold text-[#a1a1a6]">BidForge</span>
            <span>— Precision Upwork Proposal Engine</span>
          </div>
          <div className="flex items-center space-x-4 text-[11px] text-[#48484a]">
            <button onClick={() => setCurrentView('landing')} className="hover:text-white transition-colors">
              Overview
            </button>
            <span>•</span>
            <button onClick={() => handleLaunchApp('job')} className="hover:text-white transition-colors">
              Job Scanner
            </button>
            <span>•</span>
            <button onClick={() => handleLaunchApp('portfolio')} className="hover:text-white transition-colors">
              Portfolio Vault
            </button>
          </div>
        </div>
      </footer>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        setSettings={setSettings}
        onTriggerToast={triggerToast}
      />
    </div>
  );
}
