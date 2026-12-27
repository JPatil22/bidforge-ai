import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import Segmented from './Segmented';
import { stagger } from '../services/motion';
import { importPortfolio } from '../services/api';
import { DEFAULT_PORTFOLIO } from '../services/mockData';
import { EMPTY_PORTFOLIO, addSkills, hasSampleProof, isSamplePortfolio, mergeImport } from '../services/portfolio';

const IMPORT_MODES = [
  { value: 'url', label: 'Website' },
  { value: 'text', label: 'Paste text' }
];

const PROJECT_FIELDS = [
  { field: 'title', label: 'Project name', placeholder: 'What you built' },
  { field: 'client', label: 'Client or industry', placeholder: 'Who it was for' },
  { field: 'description', label: 'What you did', placeholder: 'What the problem was and how you solved it', isLong: true },
  { field: 'metrics', label: 'Result', placeholder: 'A real result, e.g. checkout errors down 40%', isWide: true }
];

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
    <div className="mx-auto max-w-4xl space-y-6 pb-20 pt-6 sm:pt-8">
      <div className="flex animate-rise flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Your portfolio</h1>
          <p className="mt-2 max-w-[56ch] text-base leading-relaxed text-muted">
            Proposals are written from what you list here, so keep it true and up to date.
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button onClick={handleStartBlank} className="btn btn-sm btn-quiet">Start blank</button>
          <button onClick={handleLoadDemo} className="btn btn-sm btn-quiet">Load a sample</button>
        </div>
      </div>

      {hasSampleProof(portfolio) && (
        <p className="animate-rise rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
          This still has made-up sample details. Import your own below, or start blank.
        </p>
      )}

      <section style={stagger(1)} className="card animate-rise">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold tracking-tight">Import your work</h2>
          <Segmented label="Import from" options={IMPORT_MODES} value={importMode} onChange={setImportMode} />
        </div>

        <div className={`flex flex-col gap-3 ${importMode === 'url' ? 'sm:flex-row' : ''}`}>
          {importMode === 'url' ? (
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              aria-label="Portfolio website address"
              placeholder="https://yourname.dev or https://github.com/yourname"
              className="field"
            />
          ) : (
            <textarea
              rows={7}
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              aria-label="Resume or profile text"
              placeholder="Paste your resume, Upwork profile or project notes..."
              className="field animate-rise"
            />
          )}
          <button onClick={handleImport} disabled={isScraping || !importValue} className="btn btn-primary shrink-0 sm:self-end">
            {isScraping && <span className="spinner" />}
            {isScraping ? 'Importing...' : 'Import'}
          </button>
        </div>
      </section>

      <section style={stagger(2)} className="card animate-rise space-y-5">
        <h2 className="text-xl font-bold tracking-tight">About you</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="portfolio-name" className="field-label">Name or business</label>
            <input id="portfolio-name" type="text" value={portfolio.name} onChange={(e) => setPortfolio(p => ({ ...p, name: e.target.value }))} className="field" />
          </div>
          <div>
            <label htmlFor="portfolio-title" className="field-label">What you do</label>
            <input id="portfolio-title" type="text" value={portfolio.title} onChange={(e) => setPortfolio(p => ({ ...p, title: e.target.value }))} className="field" />
          </div>
        </div>
        <div>
          <label htmlFor="portfolio-bio" className="field-label">Bio</label>
          <textarea id="portfolio-bio" rows={3} value={portfolio.bio} onChange={(e) => setPortfolio(p => ({ ...p, bio: e.target.value }))} className="field" />
        </div>
        <div>
          <label htmlFor="portfolio-skills" className="field-label">Skills and tools</label>
          {portfolio.techStack.length > 0 && (
            <ul className="mb-3 flex flex-wrap gap-2">
              {portfolio.techStack.map(tag => (
                <li key={tag} className="inline-flex animate-pop items-center rounded-lg bg-surface pl-3 text-sm font-medium">
                  {tag}
                  <button
                    type="button"
                    aria-label={`Remove ${tag}`}
                    onClick={() => handleRemoveTag(tag)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:text-bad"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <input
            id="portfolio-skills"
            type="text"
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            onKeyDown={handleAddTag}
            placeholder="Add a skill and press Enter. Use commas for several."
            className="field"
          />
        </div>
      </section>

      <section style={stagger(3)} className="card animate-rise">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold tracking-tight">Projects</h2>
          <button onClick={handleAddProject} className="btn btn-sm btn-quiet">
            <Plus className="h-3.5 w-3.5" />
            Add project
          </button>
        </div>

        {portfolio.projects.length === 0 && (
          <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-muted">
            Real projects with real results make the strongest proposals. Import them above or add one by hand.
          </p>
        )}

        <div className="divide-y divide-line">
          {portfolio.projects.map((proj, idx) => (
            <div key={idx} className="grid animate-rise gap-4 py-5 last:pb-0 sm:grid-cols-2">
              {PROJECT_FIELDS.map(({ field, label, placeholder, isLong, isWide }) => {
                const Input = isLong ? 'textarea' : 'input';
                return (
                  <div key={field} className={isLong || isWide ? 'sm:col-span-2' : ''}>
                    <label htmlFor={`project-${idx}-${field}`} className="field-label">{label}</label>
                    <Input
                      id={`project-${idx}-${field}`}
                      {...(isLong ? { rows: 3 } : { type: 'text' })}
                      value={proj[field]}
                      placeholder={placeholder}
                      onChange={(e) => handleUpdateProject(idx, field, e.target.value)}
                      className="field"
                    />
                  </div>
                );
              })}
              <button
                onClick={() => handleDeleteProject(idx)}
                aria-label={`Remove project ${proj.title || idx + 1}`}
                className="btn btn-sm justify-self-start px-0 text-muted hover:text-bad"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove project
              </button>
            </div>
          ))}
        </div>
      </section>

      <section style={stagger(4)} className="card animate-rise">
        <h2 className="text-xl font-bold tracking-tight">Something that went wrong, and how you fixed it</h2>
        <p className="mb-4 mt-2 max-w-[62ch] text-sm leading-relaxed text-muted">
          Good clients often ask "What broke, and how did you find out?" A true story here gives your proposal a real answer.
        </p>
        <textarea
          rows={3}
          aria-label="A real incident and how you handled it"
          value={portfolio.failureStory}
          onChange={(e) => setPortfolio(p => ({ ...p, failureStory: e.target.value }))}
          className="field"
        />
      </section>
    </div>
  );
}
