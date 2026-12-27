import React, { useState, useEffect, useRef } from 'react';
import Navbar from './components/Navbar';
import LandingPage from './components/LandingPage';
import PortfolioVault from './components/PortfolioVault';
import JobAnalyzer from './components/JobAnalyzer';
import ProposalStudio from './components/ProposalStudio';
import SettingsModal from './components/SettingsModal';
import PrivacyModal from './components/PrivacyModal';
import Toast from './components/Toast';
import { SAMPLE_JOBS } from './services/mockData';
import { analyzeJob, generateFullProposal, getConfiguredProviders } from './services/api';
import { confirmSkill } from './services/fit';
import { addSkills, EMPTY_PORTFOLIO, hasSampleProof, isEmptyPortfolio, isValidPortfolio, startingPortfolio } from './services/portfolio';
import { readStored, writeStored } from './services/storage';

export default function App() {
  // Current High-Level View: 'landing' or 'app'
  const [currentView, setCurrentView] = useState('landing');

  // Active Workspace Tab: 'job' | 'proposal' | 'portfolio'
  const [activeTab, setActiveTab] = useState('job');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);

  // Floating Toast state (Apple Dynamic Island style)
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const toastTimer = useRef(null);

  const triggerToast = (message, type = 'success') => {
    clearTimeout(toastTimer.current);
    setToast({ message, type });
    // Errors say what to do next, so leave them up for longer
    toastTimer.current = setTimeout(() => {
      setToast({ message: '', type: 'success' });
    }, type === 'error' ? 8000 : 3200);
  };

  // Portfolio State (persisted in localStorage)
  const [portfolio, setPortfolio] = useState(() => startingPortfolio(readStored('bidforge_portfolio', EMPTY_PORTFOLIO, isValidPortfolio)));

  // Settings State
  const [settings, setSettings] = useState(() =>
    readStored('bidforge_settings', { provider: 'builtin', apiKey: '', tone: 'authoritative' }));

  // Job & Proposal State (persisted, so a refresh doesn't lose the work).
  // The analysis and proposal remember which job they were made for.
  const [draft] = useState(() => readStored('bidforge_draft', {}));
  const [jobText, setJobText] = useState(typeof draft.jobText === 'string' ? draft.jobText : SAMPLE_JOBS[0].text);
  const [analysis, setAnalysis] = useState(draft.analysis || null);
  const [proposal, setProposal] = useState(draft.proposal || null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  // Never show or use an analysis of a different job,
  // or canned demo output once a real AI provider is in use
  const isStaleDemo = (saved, provider = settings.provider) => Boolean(saved?.demo) && provider !== 'builtin';
  const currentAnalysis = analysis?.jobText === jobText && !isStaleDemo(analysis) ? analysis.data : null;
  const currentProposal = isStaleDemo(proposal) ? null : proposal;
  // The skills match goes out of date when the portfolio changes
  const portfolioKey = JSON.stringify(portfolio);
  const isAnalysisOutdated = Boolean(currentAnalysis) && analysis.portfolioKey !== portfolioKey;

  // First visit: use an AI provider the server already has a key for, instead of the demo engine
  const providerCheck = useRef(null);
  useEffect(() => {
    if (localStorage.getItem('bidforge_settings')) return;
    providerCheck.current = getConfiguredProviders().then(([provider]) => {
      if (provider) setSettings(s => (s.provider === 'builtin' ? { ...s, provider } : s));
      return provider;
    });
  }, []);

  // Requests wait for that check, so a quick click can't get canned demo results
  const getSettings = async () => {
    const detected = await providerCheck.current;
    const unset = settings.provider === 'builtin' && !localStorage.getItem('bidforge_settings');
    return detected && unset ? { ...settings, provider: detected } : settings;
  };

  // Save changes
  useEffect(() => writeStored('bidforge_portfolio', portfolio), [portfolio]);
  useEffect(() => writeStored('bidforge_draft', { jobText, analysis, proposal }), [jobText, analysis, proposal]);

  // Handler for analyzing job
  const handleAnalyzeJob = async () => {
    if (!jobText.trim()) return;
    setIsAnalyzing(true);
    try {
      const active = await getSettings();
      const data = await analyzeJob(jobText, portfolio, active);
      setAnalysis({ jobText, portfolioKey, data, demo: active.provider === 'builtin' });
      const count = data.traps?.length || 0;
      triggerToast(`Job analyzed: ${count} key ${count === 1 ? 'requirement' : 'requirements'} to address`, 'info');
    } catch (err) {
      triggerToast(err.message || 'Job analysis failed', 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Handler for generating proposal
  const handleGenerateProposal = async () => {
    if (!jobText.trim()) {
      triggerToast('Paste a job post first', 'error');
      return;
    }
    if (currentProposal?.edited && !window.confirm('This replaces the current proposal, including your edits. Continue?')) return;
    setIsGenerating(true);
    try {
      const active = await getSettings();
      const demo = active.provider === 'builtin';
      let jobAnalysis = currentAnalysis;
      if (!jobAnalysis || isAnalysisOutdated || isStaleDemo(analysis, active.provider)) {
        jobAnalysis = await analyzeJob(jobText, portfolio, active);
        setAnalysis({ jobText, portfolioKey, data: jobAnalysis, demo });
      }
      const data = await generateFullProposal(jobText, portfolio, jobAnalysis, active);
      setProposal({ jobText, data, edited: false, demo });
      setActiveTab('proposal');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      triggerToast('Proposal and question answers generated!', 'success');
    } catch (err) {
      triggerToast(err.message || 'Proposal generation failed', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleEditProposal = (changes) => {
    setProposal(p => ({ ...p, edited: true, data: { ...p.data, ...changes } }));
  };

  // The user has a skill the job wants but the portfolio didn't list
  const handleAddSkill = (skill) => {
    const updated = { ...portfolio, techStack: addSkills(portfolio.techStack, [skill]) };
    setPortfolio(updated);
    setAnalysis(a => ({
      ...a,
      portfolioKey: isAnalysisOutdated ? a.portfolioKey : JSON.stringify(updated),
      data: { ...a.data, skills: confirmSkill(a.data.skills, skill) }
    }));
    triggerToast(`Added ${skill} to your skills`, 'success');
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
    <div className="min-h-screen overflow-x-clip bg-black text-[#f5f5f7] flex flex-col font-sans selection:bg-white selection:text-black">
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

            {activeTab !== 'portfolio' && settings.provider !== 'builtin' && (hasSampleProof(portfolio) || isEmptyPortfolio(portfolio)) && (
              <div className="max-w-4xl mx-auto mb-4 px-4 py-3 rounded-2xl bg-apple-amber/10 border border-apple-amber/25 text-xs text-[#f5f5f7] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span>
                  {isEmptyPortfolio(portfolio) ? (
                    <>
                      <span className="font-semibold text-apple-amber">No portfolio yet.</span>{' '}
                      Add your website, resume or Upwork profile, so your skills match and proposals use your real work.
                    </>
                  ) : (
                    <>
                      <span className="font-semibold text-apple-amber">Sample portfolio.</span>{' '}
                      Your portfolio still has made-up "Alex Rivera" details. Proposals will present them as yours, so add your own before you send one.
                    </>
                  )}
                </span>
                <button
                  onClick={() => setActiveTab('portfolio')}
                  className="shrink-0 px-3 py-1 rounded-full bg-white text-black font-semibold hover:bg-[#e5e5e7] transition-all"
                >
                  Add my portfolio
                </button>
              </div>
            )}

            {activeTab === 'job' && (
              <JobAnalyzer
                jobText={jobText}
                setJobText={setJobText}
                analysis={currentAnalysis}
                isOutdated={isAnalysisOutdated}
                isAnalyzing={isAnalyzing}
                isGenerating={isGenerating}
                onAnalyze={handleAnalyzeJob}
                onProceedToProposal={handleGenerateProposal}
                onAddSkill={handleAddSkill}
                onOpenPrivacy={() => setIsPrivacyOpen(true)}
                onTriggerToast={triggerToast}
              />
            )}

            {activeTab === 'proposal' && (
              <ProposalStudio
                proposal={currentProposal?.data}
                proposalJob={currentProposal?.jobText}
                isCurrentJob={currentProposal?.jobText === jobText}
                isGenerating={isGenerating}
                onEdit={handleEditProposal}
                onRegenerate={handleGenerateProposal}
                onTriggerToast={triggerToast}
              />
            )}

            {activeTab === 'portfolio' && (
              <PortfolioVault
                portfolio={portfolio}
                setPortfolio={setPortfolio}
                getSettings={getSettings}
                onTriggerToast={triggerToast}
              />
            )}
          </>
        )}
      </main>

      {/* Apple Minimalist Footer */}
      <footer className="border-t border-white/[0.06] bg-black py-8 text-center text-xs text-[#86868b]">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <span className="font-semibold text-[#a1a1a6]">BidForge</span>
            <span>— Precision Upwork Proposal Engine</span>
          </div>
          <div className="flex items-center space-x-3 text-[11px] text-[#86868b]">
            <button onClick={() => setCurrentView('landing')} className="min-h-6 hover:text-white transition-colors">
              Overview
            </button>
            <span>•</span>
            <button onClick={() => handleLaunchApp('job')} className="min-h-6 hover:text-white transition-colors">
              Job Scanner
            </button>
            <span>•</span>
            <button onClick={() => handleLaunchApp('portfolio')} className="min-h-6 hover:text-white transition-colors">
              Portfolio Vault
            </button>
            <span>•</span>
            <button onClick={() => setIsPrivacyOpen(true)} className="min-h-6 hover:text-white transition-colors">
              Privacy
            </button>
          </div>
        </div>
      </footer>

      {isPrivacyOpen && <PrivacyModal onClose={() => setIsPrivacyOpen(false)} />}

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
