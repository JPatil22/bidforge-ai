import React, { useState } from 'react';
import { 
  Globe, 
  Sparkles, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  AlertTriangle, 
  Briefcase, 
  Layers, 
  RefreshCw,
  Code2,
  ArrowRight,
  ExternalLink
} from 'lucide-react';
import { scrapePortfolioUrl } from '../services/api';
import { DEFAULT_PORTFOLIO } from '../services/mockData';

// The untouched sample profile shouldn't be mixed with real data
const isSamplePortfolio = (p) =>
  p.name === DEFAULT_PORTFOLIO.name &&
  JSON.stringify(p.projects) === JSON.stringify(DEFAULT_PORTFOLIO.projects);

const EMPTY_PORTFOLIO = { name: '', title: '', portfolioUrl: '', bio: '', techStack: [], projects: [], failureStory: '' };

export default function PortfolioVault({ portfolio, setPortfolio, settings = {}, onTriggerToast }) {
  const [urlInput, setUrlInput] = useState(portfolio.portfolioUrl || '');
  const [isScraping, setIsScraping] = useState(false);
  const [newTag, setNewTag] = useState('');

  const handleScrape = async () => {
    if (!urlInput.trim()) return;
    setIsScraping(true);
    try {
      const data = await scrapePortfolioUrl(urlInput.trim(), settings);
      const profile = data.profile;
      const replacedSample = isSamplePortfolio(portfolio);
      const base = replacedSample ? EMPTY_PORTFOLIO : portfolio;
      const knownTitles = new Set(base.projects.map(p => p.title.toLowerCase()));
      const newProjects = (profile?.projects || []).filter(p => p.title && !knownTitles.has(p.title.toLowerCase()));
      const newTech = profile ? profile.techStack : (data.detectedTech || []);

      setPortfolio({
        ...base,
        portfolioUrl: data.url,
        name: base.name || profile?.name || '',
        title: base.title || profile?.title || '',
        bio: base.bio || profile?.bio || data.description || '',
        techStack: Array.from(new Set([...base.techStack, ...newTech])),
        projects: [...base.projects, ...newProjects]
      });

      const summary = `Imported ${newProjects.length} case ${newProjects.length === 1 ? 'study' : 'studies'} and ${newTech.length} skills from ${data.title || data.url}`;
      if (data.extractionError) {
        onTriggerToast(`${summary}. ${data.extractionError}`, 'error');
      } else if (!profile) {
        onTriggerToast(`${summary}. Choose an AI provider in Settings to also import case studies.`, 'info');
      } else {
        onTriggerToast(replacedSample ? `${summary} (replaced the sample profile)` : summary, 'success');
      }
    } catch (err) {
      onTriggerToast(err.message || 'Could not read that portfolio page.', 'error');
    } finally {
      setIsScraping(false);
    }
  };

  const handleLoadDemo = () => {
    setPortfolio(DEFAULT_PORTFOLIO);
    setUrlInput(DEFAULT_PORTFOLIO.portfolioUrl);
    onTriggerToast('Loaded Apple-grade AI Engineer profile with production case studies.', 'info');
  };

  const handleAddTag = (e) => {
    if (e.key === 'Enter' && newTag.trim()) {
      e.preventDefault();
      if (!portfolio.techStack.includes(newTag.trim())) {
        setPortfolio(prev => ({
          ...prev,
          techStack: [...prev.techStack, newTag.trim()]
        }));
      }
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
        {
          title: 'Client Workflow & Data Pipeline',
          client: 'Enterprise Financial Client',
          description: 'Deployed an automated ingestion and document review engine with strict schema validation.',
          metrics: 'Processed 50,000+ files with zero schema drop errors.'
        }
      ]
    }));
    onTriggerToast('Added new production case study', 'info');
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
          Clients discard generic ChatGPT bids. BidForge anchors every sentence in your 
          real case studies, verified stack, and production metrics.
        </p>

        <div className="pt-2">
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
              Sync External Portfolio
            </span>
          </div>
          <span className="text-[11px] text-[#6e6e73]">Website, GitHub, or Resume Link</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="e.g. https://alexrivera.dev or https://github.com/alexrivera"
              className="w-full bg-black/40 border border-white/[0.08] rounded-xl pl-3.5 pr-4 py-2.5 text-xs text-[#f5f5f7] placeholder:text-[#6e6e73] focus:outline-none focus:border-white/25 transition-all"
            />
          </div>
          <button
            onClick={handleScrape}
            disabled={isScraping || !urlInput.trim()}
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
                <span>Extract Proof</span>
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
            <label className="block text-[11px] font-medium text-[#86868b] mb-1.5">Full Name / Practice</label>
            <input
              type="text"
              value={portfolio.name}
              onChange={(e) => setPortfolio(p => ({ ...p, name: e.target.value }))}
              className="w-full bg-black/30 border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs text-[#f5f5f7] focus:outline-none focus:border-white/25 transition-all"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#86868b] mb-1.5">Specialization Title</label>
            <input
              type="text"
              value={portfolio.title}
              onChange={(e) => setPortfolio(p => ({ ...p, title: e.target.value }))}
              className="w-full bg-black/30 border border-white/[0.08] rounded-xl px-3.5 py-2 text-xs text-[#f5f5f7] focus:outline-none focus:border-white/25 transition-all"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#86868b] mb-1.5">Core Philosophy & Bio</label>
          <textarea
            rows={3}
            value={portfolio.bio}
            onChange={(e) => setPortfolio(p => ({ ...p, bio: e.target.value }))}
            className="w-full bg-black/30 border border-white/[0.08] rounded-xl p-3 text-xs text-[#f5f5f7] focus:outline-none focus:border-white/25 transition-all leading-relaxed"
          />
        </div>

        {/* Tech Badges */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-[11px] font-medium text-[#86868b]">
              Verified Tech Stack ({portfolio.techStack.length})
            </label>
            <span className="text-[10px] text-[#6e6e73]">Press Enter to add custom tools</span>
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
                  onClick={() => handleRemoveTag(tag)}
                  className="text-[#86868b] hover:text-white transition-colors ml-0.5"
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
              placeholder="+ Add tag..."
              className="bg-transparent text-xs text-[#f5f5f7] placeholder:text-[#6e6e73] focus:outline-none min-w-[100px] px-2 py-0.5"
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
                className="absolute top-3 right-3 text-[#6e6e73] hover:text-apple-rose p-1 transition-colors"
                title="Remove case study"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pr-6">
                <div>
                  <label className="block text-[10px] font-medium text-[#86868b] mb-1">Project Name</label>
                  <input
                    type="text"
                    value={proj.title}
                    onChange={(e) => handleUpdateProject(idx, 'title', e.target.value)}
                    className="w-full bg-black/40 border border-white/[0.06] rounded-lg px-2.5 py-1.5 text-xs text-[#f5f5f7] font-medium focus:outline-none focus:border-white/20"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-[#86868b] mb-1">Client Sector</label>
                  <input
                    type="text"
                    value={proj.client}
                    onChange={(e) => handleUpdateProject(idx, 'client', e.target.value)}
                    className="w-full bg-black/40 border border-white/[0.06] rounded-lg px-2.5 py-1.5 text-xs text-[#a1a1a6] focus:outline-none focus:border-white/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-medium text-[#86868b] mb-1">Architecture & Implementation</label>
                <textarea
                  rows={2}
                  value={proj.description}
                  onChange={(e) => handleUpdateProject(idx, 'description', e.target.value)}
                  className="w-full bg-black/40 border border-white/[0.06] rounded-lg p-2.5 text-xs text-[#f5f5f7] focus:outline-none focus:border-white/20 leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-[10px] font-medium text-apple-emerald mb-1">Reliability Metric / Outcome</label>
                <input
                  type="text"
                  value={proj.metrics}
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
          value={portfolio.failureStory}
          onChange={(e) => setPortfolio(p => ({ ...p, failureStory: e.target.value }))}
          className="w-full bg-black/40 border border-white/[0.08] rounded-xl p-3 text-xs text-[#f5f5f7] focus:outline-none focus:border-apple-amber/40 leading-relaxed"
        />
      </div>
    </div>
  );
}
