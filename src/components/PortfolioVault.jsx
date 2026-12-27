import React, { useState } from 'react';
import {
  Globe,
  Sparkles,
  Plus,
  Trash2,
  AlertTriangle,
  Briefcase,
  Layers,
  RefreshCw,
  FileX
} from 'lucide-react';
import { importPortfolio } from '../services/api';
import { DEFAULT_PORTFOLIO } from '../services/mockData';
import { EMPTY_PORTFOLIO, addSkills, hasSampleProof, isSamplePortfolio, mergeImport } from '../services/portfolio';

export default function PortfolioVault({ portfolio, setPortfolio, getSettings, onTriggerToast }) {
  // The sample's address is made up, so don't offer it for import
  const [urlInput, setUrlInput] = useState(
    portfolio.portfolioUrl === DEFAULT_PORTFOLIO.portfolioUrl ? '' : portfolio.portfolioUrl || ''
  );
  const [importMode, setImportMode] = useState('url');
  const [pastedText, setPastedText] = useState('');
  const importValue = (importMode === 'url' ? urlInput : pastedText).trim();
  const [isScraping, setIsScraping] = useState(false);
  const [newTag, setNewTag] = useState('');

  const handleImport = async () => {
    if (!importValue) return;
    setIsScraping(true);
    try {
      const data = await importPortfolio(importMode === 'url' ? { url: importValue } : { text: importValue }, await getSettings());
      const result = mergeImport(portfolio, data);
      // Merge into the latest portfolio, which may have been edited while the import ran
      setPortfolio(current => mergeImport(current, data).portfolio);

      const { addedProjects, addedSkills } = result;
      const summary = `Added ${addedProjects} case ${addedProjects === 1 ? 'study' : 'studies'} and ${addedSkills} ${addedSkills === 1 ? 'skill' : 'skills'}`;
      if (data.extractionError) {
        onTriggerToast(`${summary}. ${data.extractionError}`, 'error');
      } else if (!data.profile) {
        onTriggerToast(`${summary}. Choose an AI provider in Settings to also import case studies.`, 'info');
      } else {
        onTriggerToast(result.removedSample ? `${summary}, and removed the sample details` : summary, 'success');
        setPastedText('');
      }
    } catch (err) {
      onTriggerToast(err.message || 'Could not import that portfolio.', 'error');
    } finally {
      setIsScraping(false);
    }
  };

  const confirmReplace = () => {
    const hasOwnDetails = !isSamplePortfolio(portfolio) && JSON.stringify(portfolio) !== JSON.stringify(EMPTY_PORTFOLIO);
    return !hasOwnDetails || window.confirm('This replaces everything in your portfolio. Continue?');
  };

  const handleLoadDemo = () => {
    if (!confirmReplace()) return;
    setPortfolio(DEFAULT_PORTFOLIO);
    onTriggerToast('Loaded the sample profile. Its projects are made up.', 'info');
  };

  const handleStartBlank = () => {
    if (!confirmReplace()) return;
    setPortfolio(EMPTY_PORTFOLIO);
    setUrlInput('');
    onTriggerToast('Started a blank portfolio', 'info');
  };

  const handleAddTag = (e) => {
    if (e.key === 'Enter' && newTag.trim()) {
      e.preventDefault();
      // Commas add several at once
      setPortfolio(prev => ({ ...prev, techStack: addSkills(prev.techStack, newTag.split(',')) }));
      setNewTag('');
    }
  };

  const handleRemoveTag = (tag) => {
    setPortfolio(prev => ({
      ...prev,
      techStack: prev.techStack.filter(t => t !== tag)
    }));
  };

  const handleAddProject = () => {
    setPortfolio(prev => ({
      ...prev,
      projects: [
        ...prev.projects,
        // Blank on purpose: the AI treats whatever is here as true
        { title: '', client: '', description: '', metrics: '' }
      ]
    }));
  };

  const handleUpdateProject = (index, field, value) => {
    setPortfolio(prev => {
      const updated = [...prev.projects];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, projects: updated };
    });
  };

  const handleDeleteProject = (index) => {
    setPortfolio(prev => ({
      ...prev,
      projects: prev.projects.filter((_, i) => i !== index)
    }));
    onTriggerToast('Case study deleted', 'info');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-10 pb-20 animate-fade-in">
      {/* Hero Intro */}
      <div className="text-center pt-4 pb-2 space-y-3">
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/[0.05] border border-white/[0.08] text-[11px] font-medium text-[#a1a1a6] tracking-tight">
          <Sparkles className="w-3 h-3 text-apple-blue" />
          <span>The Grounded Proof Engine</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#f5f5f7]">
          Your Portfolio Vault.
        </h1>
        <p className="text-sm text-[#86868b] max-w-xl mx-auto font-normal leading-relaxed">
          Clients discard generic ChatGPT bids. BidForge writes from the case studies, skills and
          results you list here, so keep them true and up to date.
        </p>

        {hasSampleProof(portfolio) && (
          <p className="text-xs text-apple-amber max-w-xl mx-auto">
            This still has made-up sample details. Import your own below, or start blank.
          </p>
        )}

        <div className="pt-2 flex flex-wrap justify-center gap-2">
          <button
            onClick={handleStartBlank}
            className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.1] text-xs font-medium text-[#f5f5f7] border border-white/[0.1] transition-all"
          >
            <FileX className="w-3 h-3 text-apple-blue" />
            <span>Start Blank</span>
          </button>
          <button
            onClick={handleLoadDemo}
            className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.1] text-xs font-medium text-[#f5f5f7] border border-white/[0.1] transition-all"
          >
            <RefreshCw className="w-3 h-3 text-apple-blue" />
            <span>Load Sample Profile</span>
          </button>
        </div>
      </div>

      {/* URL Scraping Box */}
      <div className="apple-glass-card rounded-2xl p-6 transition-all">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <Globe className="w-4 h-4 text-apple-blue" />
            <span className="text-xs font-semibold tracking-tight uppercase text-[#a1a1a6]">
              Import Your Portfolio
            </span>
          </div>
          <div className="inline-flex p-1 rounded-full bg-black/40 border border-white/[0.08]">
            {[['url', 'Website'], ['text', 'Paste text']].map(([mode, label]) => (
              <button
                key={mode}
                onClick={() => setImportMode(mode)}
                className={`px-3 py-1 rounded-full text-xs font-medium tracking-tight transition-all ${importMode === mode ? 'bg-white text-black font-semibold' : 'text-[#86868b] hover:text-[#f5f5f7]'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className={`flex flex-col gap-2.5 ${importMode === 'url' ? 'sm:flex-row' : ''}`}>
          <div className="relative flex-1">
            {importMode === 'url' ? (
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                aria-label="Portfolio website address"
                placeholder="e.g. https://yourname.dev or https://github.com/yourname"
                className="w-full bg-black/40 border border-white/[0.08] rounded-xl pl-3.5 pr-4 py-2.5 text-xs text-[#f5f5f7] placeholder:text-[#86868b] focus:outline-none focus:border-white/25 transition-all"
              />
            ) : (
              <textarea
                rows={6}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                aria-label="Resume or profile text"
                placeholder="Paste your resume, Upwork profile or project notes..."
                className="w-full bg-black/40 border border-white/[0.08] rounded-xl p-3 text-xs text-[#f5f5f7] placeholder:text-[#86868b] focus:outline-none focus:border-white/25 transition-all leading-relaxed"
              />
            )}
          </div>
          <button
            onClick={handleImport}
            disabled={isScraping || !importValue}
            className="px-5 py-2.5 rounded-xl bg-white hover:bg-[#e5e5e7] disabled:opacity-30 text-black text-xs font-semibold tracking-tight transition-all flex items-center justify-center space-x-1.5 shrink-0"
          >
            {isScraping ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Extracting...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Import</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Identity & Bio */}
      <div className="apple-glass-card rounded-2xl p-6 space-y-5">
        <div className="flex items-center space-x-2 pb-1 border-b border-white/[0.06]">
          <Briefcase className="w-4 h-4 text-[#a1a1a6]" />
          <span className="text-xs font-semibold tracking-tight uppercase text-[#a1a1a6]">
            Identity & Value Proposition
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="portfolio-name" className="block text-[11px] font-medium text-[#86868b] mb-1.5">Full Name / Practice</label>
            <input
              id="portfolio-name"
              type="text"
              value={portfolio.name}
              onChange={(e) => setPortfolio(p => ({ ...p, name: e.target.value }))}
              className="w-full bg-black/30 border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs text-[#f5f5f7] focus:outline-none focus:border-white/25 transition-all"
            />
          </div>
          <div>
            <label htmlFor="portfolio-title" className="block text-[11px] font-medium text-[#86868b] mb-1.5">Specialization Title</label>
            <input
              id="portfolio-title"
              type="text"
              value={portfolio.title}
              onChange={(e) => setPortfolio(p => ({ ...p, title: e.target.value }))}
              className="w-full bg-black/30 border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs text-[#f5f5f7] focus:outline-none focus:border-white/25 transition-all"
            />
          </div>
        </div>

        <div>
          <label htmlFor="portfolio-bio" className="block text-[11px] font-medium text-[#86868b] mb-1.5">Core Philosophy & Bio</label>
          <textarea
            id="portfolio-bio"
            rows={3}
            value={portfolio.bio}
            onChange={(e) => setPortfolio(p => ({ ...p, bio: e.target.value }))}
            className="w-full bg-black/30 border border-white/[0.08] rounded-xl p-3 text-xs text-[#f5f5f7] focus:outline-none focus:border-white/25 transition-all leading-relaxed"
          />
        </div>

        {/* Tech Badges */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-medium text-[#86868b]">
              Skills & Tools ({portfolio.techStack.length})
            </span>
            <span className="text-[10px] text-[#86868b]">Press Enter to add, commas for several</span>
          </div>
          <div className="flex flex-wrap gap-1.5 p-2.5 bg-black/30 border border-white/[0.08] rounded-xl min-h-[46px] items-center">
            {portfolio.techStack.map(tag => (
              <span
                key={tag}
                className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-white/[0.06] text-[#e5e5e7] border border-white/[0.08] text-[11px] font-medium transition-all hover:bg-white/[0.09]"
              >
                <span>{tag}</span>
                <button
                  type="button"
                  aria-label={`Remove ${tag}`}
                  onClick={() => handleRemoveTag(tag)}
                  className="text-[#86868b] hover:text-white transition-colors min-w-6 min-h-6 -my-1 -mr-1.5"
                >
                  ×
                </button>
              </span>
            ))}
            <input
              type="text"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={handleAddTag}
              aria-label="Add a skill"
              placeholder="+ Add skill..."
              className="bg-transparent text-xs text-[#f5f5f7] placeholder:text-[#86868b] focus:outline-none min-w-[100px] px-2 py-0.5"
            />
          </div>
        </div>
      </div>

      {/* Production Case Studies */}
      <div className="apple-glass-card rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between pb-1 border-b border-white/[0.06]">
          <div className="flex items-center space-x-2">
            <Layers className="w-4 h-4 text-[#a1a1a6]" />
            <span className="text-xs font-semibold tracking-tight uppercase text-[#a1a1a6]">
              Real Production Case Studies ({portfolio.projects.length})
            </span>
          </div>
          <button
            onClick={handleAddProject}
            className="px-3 py-1 rounded-full bg-white/[0.06] hover:bg-white/[0.1] text-xs font-medium text-[#f5f5f7] border border-white/[0.08] flex items-center space-x-1 transition-all"
          >
            <Plus className="w-3 h-3" />
            <span>Add Case Study</span>
          </button>
        </div>

        <div className="space-y-4">
          {portfolio.projects.map((proj, idx) => (
            <div key={idx} className="bg-black/40 border border-white/[0.06] rounded-xl p-4 space-y-3 relative group">
              <button
                onClick={() => handleDeleteProject(idx)}
                className="absolute top-3 right-3 text-[#86868b] hover:text-apple-rose p-1.5 transition-colors"
                title="Remove case study"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pr-6">
                <div>
                  <label htmlFor={`project-${idx}-title`} className="block text-[10px] font-medium text-[#86868b] mb-1">Project Name</label>
                  <input
                    id={`project-${idx}-title`}
                    type="text"
                    value={proj.title}
                    placeholder="What you built"
                    onChange={(e) => handleUpdateProject(idx, 'title', e.target.value)}
                    className="w-full bg-black/40 border border-white/[0.06] rounded-lg px-2.5 py-1.5 text-xs text-[#f5f5f7] font-medium focus:outline-none focus:border-white/20"
                  />
                </div>
                <div>
                  <label htmlFor={`project-${idx}-client`} className="block text-[10px] font-medium text-[#86868b] mb-1">Client Sector</label>
                  <input
                    id={`project-${idx}-client`}
                    type="text"
                    value={proj.client}
                    placeholder="Who it was for"
                    onChange={(e) => handleUpdateProject(idx, 'client', e.target.value)}
                    className="w-full bg-black/40 border border-white/[0.06] rounded-lg px-2.5 py-1.5 text-xs text-[#a1a1a6] focus:outline-none focus:border-white/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor={`project-${idx}-description`} className="block text-[10px] font-medium text-[#86868b] mb-1">Architecture & Implementation</label>
                <textarea
                  id={`project-${idx}-description`}
                  rows={2}
                  value={proj.description}
                  placeholder="What the problem was and how you solved it"
                  onChange={(e) => handleUpdateProject(idx, 'description', e.target.value)}
                  className="w-full bg-black/40 border border-white/[0.06] rounded-lg p-2.5 text-xs text-[#f5f5f7] focus:outline-none focus:border-white/20 leading-relaxed"
                />
              </div>

              <div>
                <label htmlFor={`project-${idx}-metrics`} className="block text-[10px] font-medium text-apple-emerald mb-1">Reliability Metric / Outcome</label>
                <input
                  id={`project-${idx}-metrics`}
                  type="text"
                  value={proj.metrics}
                  placeholder="A real result, e.g. checkout errors down 40%"
                  onChange={(e) => handleUpdateProject(idx, 'metrics', e.target.value)}
                  className="w-full bg-black/40 border border-white/[0.06] rounded-lg px-2.5 py-1.5 text-xs text-[#30d158] font-medium focus:outline-none focus:border-apple-emerald/40"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Incident & Debugging Log */}
      <div className="apple-glass-card rounded-2xl p-6 space-y-3 border-amber-500/20">
        <div className="flex items-center space-x-2 pb-1 border-b border-white/[0.06]">
          <AlertTriangle className="w-4 h-4 text-apple-amber" />
          <span className="text-xs font-semibold tracking-tight uppercase text-apple-amber">
            The Production Incident & Failure Log (Screening Q3 Weapon)
          </span>
        </div>
        <p className="text-xs text-[#86868b] leading-relaxed">
          High-tier clients ask: <em>"What broke in production, and how did you find out?"</em> Having a real incident story ready proves you are a battle-tested engineer who knows how to monitor systems.
        </p>
        <textarea
          rows={3}
          aria-label="A real incident and how you handled it"
          value={portfolio.failureStory}
          onChange={(e) => setPortfolio(p => ({ ...p, failureStory: e.target.value }))}
          className="w-full bg-black/40 border border-white/[0.08] rounded-xl p-3 text-xs text-[#f5f5f7] focus:outline-none focus:border-apple-amber/40 leading-relaxed"
        />
      </div>
    </div>
  );
}
