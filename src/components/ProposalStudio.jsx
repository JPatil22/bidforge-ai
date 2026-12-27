import React, { useState } from 'react';
import { AlertTriangle, Download, RefreshCw } from 'lucide-react';
import CopyButton from './CopyButton';
import Segmented from './Segmented';
import { stagger } from '../services/motion';
import { countPlaceholders, jobTitle, withoutNumber } from '../services/proposal';

const UPWORK_LETTER_LIMIT = 5000;

const SUMMARY_TABS = [
  { value: 'overview', label: 'The plan' },
  { value: 'strategy', label: 'Why it wins' },
  { value: 'interview', label: 'Call prep' }
];

export default function ProposalStudio({
  proposal,
  proposalJob,
  isCurrentJob,
  isGenerating,
  onEdit,
  onRegenerate,
  onOpenJob,
  onTriggerToast
}) {
  const [copiedKey, setCopiedKey] = useState(null);
  const [laymanTab, setLaymanTab] = useState('overview');

  const coverLetterText = proposal?.coverLetter || '';
  const answers = proposal?.questionAnswers || [];
  const placeholders = countPlaceholders(proposal);

  const handleCopy = async (text, key, label) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      onTriggerToast('Your browser blocked copying. Select the text and copy it yourself.', 'error');
      return;
    }
    setCopiedKey(key);
    if (placeholders > 0) {
      onTriggerToast(`Copied ${label}. Fill in the [ADD ...] placeholders before you send it.`, 'info');
    } else {
      onTriggerToast(`Copied ${label} to clipboard`, 'success');
    }
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleCopyFull = () => {
    let full = `=== COVER LETTER ===\n\n${coverLetterText}\n\n`;
    answers.forEach((item, idx) => {
      full += `=== QUESTION ${idx + 1}: ${item.question} ===\n${item.answer}\n\n`;
    });
    handleCopy(full, 'full', 'Complete Proposal');
  };

  const handleDownloadMarkdown = () => {
    let md = `# Upwork Proposal & Screening Answers\n\n`;
    if (proposal?.laymanSummary) {
      md += `## Plain English Summary\n${proposal.laymanSummary.pitchInOneSentence}\n\n`;
    }
    md += `## Cover Letter\n\n${coverLetterText}\n\n---\n\n## Screening Questions\n\n`;
    answers.forEach((item, idx) => {
      md += `### Q${idx + 1}: ${item.question}\n\n${item.answer}\n\n`;
    });

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Upwork_Proposal_${new Date().toISOString().slice(0, 10)}.md`;
    link.click();
    URL.revokeObjectURL(url);
    onTriggerToast('Downloaded proposal as Markdown (.md)', 'info');
  };

  const handleAnswerChange = (index, newAnswer) => {
    onEdit({ questionAnswers: answers.map((item, i) => (i === index ? { ...item, answer: newAnswer } : item)) });
  };

  if (isGenerating && (!proposal || !isCurrentJob)) {
    return (
      <div role="status" className="mx-auto max-w-4xl animate-rise space-y-6 pb-20 pt-6 sm:pt-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Writing your proposal...</h1>
          <p className="mt-2 text-base text-muted">Usually under a minute.</p>
        </div>
        <div className="card space-y-3" aria-hidden="true">
          {[42, 96, 90, 74, 0, 94, 88, 60].map((width, i) => (
            <div key={i} style={{ width: `${width}%` }} className={width ? 'skeleton h-3.5' : 'h-2'} />
          ))}
        </div>
      </div>
    );
  }

  if (!proposal) {
    return (
      <div className="mx-auto max-w-xl animate-rise py-24 text-center">
        <h1 className="text-2xl font-bold tracking-tight">No proposal yet</h1>
        <p className="mx-auto mt-2 max-w-md text-base leading-relaxed text-muted">
          Analyze a job post first, then choose "Write my proposal". It will appear here.
        </p>
        <button onClick={onOpenJob} className="btn btn-primary mt-6">Check a job post</button>
      </div>
    );
  }

  const summary = proposal.laymanSummary;
  const pricing = proposal.pricingRecommendation;

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-20 pt-6 sm:pt-8">
      <div className="animate-rise">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Your proposal</h1>
        <p className="mt-2 text-base text-muted">Written for: {jobTitle(proposalJob)}</p>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <CopyButton primary label="Copy everything" copied={copiedKey === 'full'} onClick={handleCopyFull} />
          <button onClick={handleDownloadMarkdown} className="btn btn-sm btn-quiet">
            <Download className="h-3.5 w-3.5" />
            Download
          </button>
          <button onClick={onRegenerate} disabled={isGenerating} className="btn btn-sm btn-quiet">
            <RefreshCw className={`h-3.5 w-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
            {isGenerating ? 'Rewriting...' : 'Rewrite'}
          </button>
        </div>

        {!isCurrentJob && (
          <p className="mt-5 rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
            The job scanner now has a different job. Rewrite to get a proposal for that one.
          </p>
        )}

        {placeholders > 0 && (
          <p className="mt-5 flex items-start gap-2.5 rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {placeholders} {placeholders === 1 ? 'place needs' : 'places need'} a real example from you. Search for "[ADD" below and fill {placeholders === 1 ? 'it' : 'them'} in before you send this.
            </span>
          </p>
        )}
      </div>

      <section style={stagger(1)} className="card animate-rise">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Cover letter</h2>
            <p className={`text-[13px] tabular-nums ${coverLetterText.length > UPWORK_LETTER_LIMIT ? 'font-semibold text-bad' : 'text-muted'}`}>
              {coverLetterText.split(/\s+/).filter(Boolean).length} words, {coverLetterText.length.toLocaleString()} of {UPWORK_LETTER_LIMIT.toLocaleString()} characters
            </p>
          </div>
          <CopyButton label="Copy letter" copied={copiedKey === 'cover'} onClick={() => handleCopy(coverLetterText, 'cover', 'Cover Letter')} />
        </div>
        <textarea
          rows={14}
          aria-label="Cover letter"
          value={coverLetterText}
          onChange={(e) => onEdit({ coverLetter: e.target.value })}
          className="field field-grow"
        />
      </section>

      {answers.length > 0 && (
        <section style={stagger(2)} className="card animate-rise">
          <h2 className="text-xl font-bold tracking-tight">Screening answers</h2>
          <div className="divide-y divide-line">
            {answers.map((item, idx) => (
              <div key={idx} className="py-5 last:pb-0">
                <div className="mb-3 flex items-start justify-between gap-4">
                  <h3 className="text-[15px] font-semibold leading-snug">{idx + 1}. {withoutNumber(item.question)}</h3>
                  <CopyButton label="Copy" copied={copiedKey === `q_${idx}`} onClick={() => handleCopy(item.answer, `q_${idx}`, `Question ${idx + 1}`)} />
                </div>
                <textarea
                  rows={5}
                  aria-label={`Answer to question ${idx + 1}`}
                  value={item.answer}
                  onChange={(e) => handleAnswerChange(idx, e.target.value)}
                  className="field field-grow"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {pricing?.model && (
        <section style={stagger(3)} className="card grid animate-rise gap-5 sm:grid-cols-2">
          <div>
            <h2 className="text-sm font-medium text-muted">Suggested quote</h2>
            <p className="mt-1 text-[15px] font-semibold leading-relaxed">{pricing.model}</p>
          </div>
          {pricing.ongoingMaintenance && (
            <div>
              <h2 className="text-sm font-medium text-muted">Ongoing work to offer</h2>
              <p className="mt-1 text-[15px] font-semibold leading-relaxed">{pricing.ongoingMaintenance}</p>
            </div>
          )}
        </section>
      )}

      {summary && (
        <section style={stagger(4)} className="card animate-rise">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold tracking-tight">In plain English</h2>
            <CopyButton
              label="Copy summary"
              copied={copiedKey === 'layman'}
              onClick={() => {
                const summaryText = `THE ELEVATOR PITCH:\n${summary.pitchInOneSentence}\n\nWHAT WE ARE BUILDING:\n` +
                  summary.keyPillars.map(p => `${p.title}: ${p.desc}`).join('\n') +
                  `\n\nWHY THIS BEATS OTHER BIDS:\n${summary.whyThisWins}`;
                handleCopy(summaryText, 'layman', 'Plain English Summary');
              }}
            />
          </div>
          {summary.pitchInOneSentence && (
            <p className="mt-3 max-w-[65ch] text-base leading-relaxed">{summary.pitchInOneSentence}</p>
          )}

          <Segmented label="Summary sections" options={SUMMARY_TABS} value={laymanTab} onChange={setLaymanTab} className="mt-5" />

          <div key={laymanTab} className="mt-4 animate-rise">
            {laymanTab === 'overview' && (
              <dl className="grid gap-3 sm:grid-cols-2">
                {summary.keyPillars.map((p, idx) => (
                  <div key={idx} className="panel">
                    <dt className="text-[15px] font-semibold">{p.title}</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-muted">{p.desc}</dd>
                  </div>
                ))}
              </dl>
            )}
            {laymanTab === 'strategy' && (
              <p className="panel text-[15px] leading-relaxed">{summary.whyThisWins}</p>
            )}
            {laymanTab === 'interview' && (
              <dl className="space-y-3">
                {summary.interviewCheatSheet.map((item, idx) => (
                  <div key={idx} className="panel">
                    <dt className="text-[15px] font-semibold">{item.q}</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-muted">{item.a}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
