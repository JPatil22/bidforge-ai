import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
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
import { startingJobText } from './services/proposal';
import { readStored, writeStored } from './services/storage';

function Notice({ title, action, onAction, children }) {
  return (
    <div className="mx-auto mt-6 flex max-w-4xl animate-rise flex-col justify-between gap-3 rounded-xl bg-warn-soft px-4 py-3 text-sm leading-relaxed sm:flex-row sm:items-center">
      <p><strong className="font-semibold text-warn">{title}</strong> {children}</p>
      <button onClick={onAction} className="btn btn-sm btn-quiet shrink-0 self-start sm:self-auto">{action}</button>
    </div>
  );
}

export default function App() {
  // Current High-Level View: 'landing' or 'app'
  const [currentView, setCurrentView] = useState('landing');

  // Active Workspace Tab: 'job' | 'proposal' | 'portfolio'
  const [activeTab, setActiveTab] = useState('job');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);

  // Floating toast state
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
  const [jobText, setJobText] = useState(() => startingJobText(draft));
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

  // Each screen starts at its top
  useLayoutEffect(() => {
    window.scrollTo(0, 0); // in braces: newer browsers return a promise, which React would take for a cleanup
  }, [currentView, activeTab]);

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
    if (currentProposal?.edited && !window.confirm('This replaces the current letter, including your edits. Continue?')) return;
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
      setProposal({ jobText, data, edited: false, demo, jobKind: jobAnalysis.jobKind });
      setActiveTab('proposal');
      triggerToast('Your cover letter is ready', 'success');
    } catch (err) {
      triggerToast(err.message || 'Could not write the letter', 'error');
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
  };

  const handleSelectSampleJob = (jobId) => {
    const found = SAMPLE_JOBS.find(j => j.id === jobId);
    if (found) {
      setJobText(found.text);
      triggerToast(`Loaded: ${found.title.slice(0, 35)}...`, 'info');
    }
  };

  const closeToast = () => setToast({ message: '', type: 'success' });

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <Toast message={toast.message} type={toast.type} onClose={closeToast} />

      <Navbar
        currentView={currentView}
        setCurrentView={setCurrentView}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLaunchApp={handleLaunchApp}
        onOpenSettings={() => setIsSettingsOpen(true)}
        provider={settings.provider}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6">
        {currentView === 'landing' ? (
          <LandingPage onLaunchApp={handleLaunchApp} onSelectSampleJob={handleSelectSampleJob} />
        ) : (
          <>
            {settings.provider === 'builtin' && (
              <Notice title="Demo mode." action="Choose AI provider" onAction={() => setIsSettingsOpen(true)}>
                Results are canned and written for the sample law-firm job, whatever you paste. Pick an AI provider to analyze real jobs.
              </Notice>
            )}

            {activeTab !== 'portfolio' && settings.provider !== 'builtin' && isEmptyPortfolio(portfolio) && (
              <Notice title="No experience added yet." action="Add my experience" onAction={() => setActiveTab('portfolio')}>
                Paste your resume or profile, so your skills are matched and the letter uses your real work.
              </Notice>
            )}

            {activeTab !== 'portfolio' && settings.provider !== 'builtin' && hasSampleProof(portfolio) && (
              <Notice title="Sample experience." action="Add my experience" onAction={() => setActiveTab('portfolio')}>
                You still have made-up "Alex Rivera" details. Letters will present them as yours, so add your own before you send one.
              </Notice>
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
                isForUpwork={currentProposal?.jobKind !== 'employment'}
                isGenerating={isGenerating}
                onEdit={handleEditProposal}
                onRegenerate={handleGenerateProposal}
                onOpenJob={() => setActiveTab('job')}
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

      <footer className="border-t border-line py-8 text-sm text-muted">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <span className="font-bold text-ink">BidForge</span>
          <div className="flex items-center gap-6">
            {[
              ['Job scanner', () => handleLaunchApp('job')],
              ['Your experience', () => handleLaunchApp('portfolio')],
              ['Privacy', () => setIsPrivacyOpen(true)]
            ].map(([label, onClick]) => (
              <button key={label} onClick={onClick} className="min-h-6 transition-colors hover:text-ink">{label}</button>
            ))}
          </div>
        </div>
        <p className="mx-auto mt-5 max-w-6xl px-4 text-center text-[13px] sm:px-6 sm:text-left">
          BidForge is not affiliated with or endorsed by Upwork.
        </p>
      </footer>

      {isPrivacyOpen && <PrivacyModal onClose={() => setIsPrivacyOpen(false)} />}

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
