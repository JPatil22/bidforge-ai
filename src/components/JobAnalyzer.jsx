import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import { SAMPLE_JOBS } from '../services/mockData';
import { scoreFit } from '../services/fit';
import { withoutNumber } from '../services/proposal';
import { prefersReducedMotion, scrollToElement, stagger } from '../services/motion';

const SKILL_STYLES = {
  match: { label: 'You have this', className: 'bg-good-soft text-good' },
  partial: { label: 'Related', className: 'bg-warn-soft text-warn' },
  gap: { label: 'Not shown', className: 'bg-bad-soft text-bad' }
};

const SAMPLE_LABELS = {
  'support-lead': 'Support team lead',
  'law-firm-ca': 'Upwork: law firm',
  'health-crm': 'Upwork: health network'
};

function useCountUp(target) {
  const [value, setValue] = useState(0);
  const shown = useRef(0);

  useEffect(() => {
    const from = shown.current;
    const start = performance.now();
    const duration = prefersReducedMotion() ? 0 : 900;
    let frame;
    const tick = (now) => {
      const progress = duration ? Math.min(Math.max(now - start, 0) / duration, 1) : 1;
      shown.current = Math.round(from + (target - from) * (1 - (1 - progress) ** 3));
      setValue(shown.current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return value;
}

function FitScore({ fit }) {
  const count = useCountUp(fit.score);
  const color = fit.score >= 75 ? 'bg-[#19a866]' : fit.score >= 50 ? 'bg-[#e0a100]' : 'bg-[#dc4a40]';
  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Your skills and this job</h2>
          <p className="text-sm text-muted">{fit.label}</p>
        </div>
        <p className="text-4xl font-extrabold tabular-nums tracking-tight">
          <span className="sr-only">{fit.score}% fit</span>
          <span aria-hidden="true">{count}%</span>
        </p>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface">
        <div style={{ width: `${fit.score}%` }} className={`h-full origin-left animate-grow rounded-full transition-[width] duration-700 ease-settle ${color}`} />
      </div>
    </div>
  );
}

function AnalysisSkeleton() {
  return (
    <div role="status" className="animate-rise space-y-6">
      <div className="card space-y-5">
        <p className="flex items-center gap-3 text-base font-semibold"><span className="spinner text-accent" /> Reading the job post...</p>
        {[80, 65, 72, 50].map(width => (
          <div key={width} className="space-y-2" aria-hidden="true">
            <div className="skeleton h-4" style={{ width: `${width / 2}%` }} />
            <div className="skeleton h-3" style={{ width: `${width}%` }} />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function JobAnalyzer({
  jobText,
  setJobText,
  analysis,
  isOutdated,
  isAnalyzing,
  isGenerating,
  onAnalyze,
  onProceedToProposal,
  onAddSkill,
  onOpenPrivacy,
  onTriggerToast
}) {
  const fit = scoreFit(analysis?.skills);
  const resultsRef = useRef(null);

  const wasAnalyzing = useRef(false);

  // The results start below the job post, so bring them into view: once while they load,
  // and again when they arrive, as only then is the page long enough to scroll all the way
  useEffect(() => {
    if (isAnalyzing || (wasAnalyzing.current && analysis)) scrollToElement(resultsRef.current);
    wasAnalyzing.current = isAnalyzing;
  }, [isAnalyzing]);

  const handleSelectDemo = (demo) => {
    const isOwnText = jobText.trim() && !SAMPLE_JOBS.some(j => j.text === jobText);
    if (isOwnText && !window.confirm('This replaces the job post you pasted. Continue?')) return;
    setJobText(demo.text);
    onTriggerToast(`Loaded: ${demo.title.slice(0, 40)}...`, 'info');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-20 pt-6 sm:pt-8">
      <div className="animate-rise">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Check a job post</h1>
        <p className="mt-2 max-w-[60ch] text-base leading-relaxed text-muted">
          See what they really want and how you match, then get a cover letter for it.
        </p>
      </div>

      <div style={stagger(1)} className="card animate-rise">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <label htmlFor="job-post" className="text-base font-semibold">Job post</label>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] text-muted">Try a sample:</span>
            {SAMPLE_JOBS.map(job => (
              <button
                key={job.id}
                onClick={() => handleSelectDemo(job)}
                aria-pressed={jobText === job.text}
                className={`btn btn-sm ${jobText === job.text ? 'border border-accent bg-accent-soft text-accent-dark' : 'btn-quiet'}`}
              >
                {SAMPLE_LABELS[job.id]}
              </button>
            ))}
          </div>
        </div>

        <textarea
          id="job-post"
          rows={9}
          value={jobText}
          onChange={(e) => setJobText(e.target.value)}
          placeholder="Paste the full job post here, from a job board, a company site or Upwork..."
          className="field"
        />

        <div className="mt-4 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <p className="max-w-[52ch] text-[13px] leading-relaxed text-muted">
            {jobText.length.toLocaleString()} characters. Your job post and experience are sent to the AI provider chosen in Settings.{' '}
            <button onClick={onOpenPrivacy} className="text-link">Privacy</button>
          </p>
          <button onClick={onAnalyze} disabled={isAnalyzing || !jobText.trim()} className="btn btn-primary w-full sm:w-auto">
            {isAnalyzing && <span className="spinner" />}
            {isAnalyzing ? 'Analyzing...' : 'Analyze job post'}
          </button>
        </div>
      </div>

      <div ref={resultsRef} className="scroll-mt-24">
        {isAnalyzing && <AnalysisSkeleton />}

        {analysis && !isAnalyzing && (
          <div className="space-y-6">
            {fit && (
              <section className="card animate-rise">
                <FitScore fit={fit} />
                {isOutdated && (
                  <p className="mt-4 rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
                    Your experience has changed since this check. Analyze the job again to update it.
                  </p>
                )}
                <ul className="mt-5 divide-y divide-line border-t border-line">
                  {analysis.skills.map((item, idx) => {
                    const style = SKILL_STYLES[item.status];
                    return (
                      <li key={idx} style={stagger(idx, 150)} className="flex animate-rise flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
                        <div className="min-w-0">
                          <h3 className="text-[15px] font-semibold">
                            {item.skill}
                            {item.importance === 'required' && <span className="ml-2 text-[13px] font-normal text-muted">Required</span>}
                          </h3>
                          <p className="mt-0.5 text-sm leading-relaxed text-muted">{item.evidence}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span key={item.status} className={`tag animate-pop ${style.className}`}>{style.label}</span>
                          {item.status !== 'match' && (
                            <button onClick={() => onAddSkill(item.skill)} className="btn btn-sm btn-quiet">
                              <Plus className="h-3.5 w-3.5" />
                              I have this
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <p className="border-t border-line pt-4 text-[13px] leading-relaxed text-muted">
                  Only add skills you really have: your letter will claim them.
                </p>
              </section>
            )}

            <section style={stagger(2)} className="card animate-rise">
              <h2 className="text-xl font-bold tracking-tight">What your letter must cover</h2>
              {analysis.traps?.length ? (
                <ul className={`mt-4 grid gap-3 ${analysis.traps.length > 1 ? 'sm:grid-cols-2' : ''}`}>
                  {analysis.traps.map((trap, idx) => (
                    <li key={idx} style={stagger(idx, 250)} className="panel animate-rise">
                      <span className={`tag ${trap.severity === 'CRITICAL' ? 'bg-bad-soft text-bad' : 'bg-warn-soft text-warn'}`}>
                        {trap.severity === 'CRITICAL' ? 'Must mention' : 'Preference'}
                      </span>
                      <h3 className="mt-2 text-[15px] font-semibold">{trap.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted">{trap.detail}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted">No hidden requirements found in this post.</p>
              )}
            </section>

            <div style={stagger(4)} className={`grid animate-rise gap-6 ${analysis.recommendedStack?.length ? 'lg:grid-cols-2' : ''}`}>
              <section className="card">
                <h2 className="text-xl font-bold tracking-tight">What the work involves</h2>
                <dl className="mt-4 space-y-4">
                  {analysis.scopeBuckets?.map((item, idx) => (
                    <div key={idx}>
                      <dt className="text-[15px] font-semibold">{item.name}</dt>
                      <dd className="mt-0.5 text-sm leading-relaxed text-muted">{item.desc}</dd>
                    </div>
                  ))}
                </dl>
              </section>
              {analysis.recommendedStack?.length > 0 && (
                <section className="card">
                  <h2 className="text-xl font-bold tracking-tight">Suggested tools</h2>
                  <dl className="mt-4 space-y-4">
                    {analysis.recommendedStack.map((item, idx) => (
                      <div key={idx}>
                        <dt className="text-[15px] font-semibold">{item.component}</dt>
                        <dd className="mt-0.5 text-sm leading-relaxed text-muted">{item.choice}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}
            </div>

            <section style={stagger(6)} className="card animate-rise">
              <h2 className="text-xl font-bold tracking-tight">Questions to answer</h2>
              {analysis.detectedQuestions?.length ? (
                <ol className="mt-4 space-y-3">
                  {analysis.detectedQuestions.map((q, idx) => (
                    <li key={idx} className="flex gap-3 text-[15px] leading-relaxed">
                      <span className="w-5 shrink-0 font-semibold tabular-nums text-muted">{idx + 1}.</span>
                      <span>{withoutNumber(q)}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-2 text-sm text-muted">This post asks none, so you only need the cover letter.</p>
              )}

              <div className="mt-6 flex flex-col items-start justify-between gap-4 border-t border-line pt-5 sm:flex-row sm:items-center">
                <p className="text-sm text-muted">
                  {isGenerating ? 'Writing from your experience...' : analysis.detectedQuestions?.length ? 'Next: a cover letter and an answer to each question.' : 'Next: your cover letter.'}
                </p>
                <button onClick={onProceedToProposal} disabled={isGenerating} className="btn btn-primary group w-full sm:w-auto">
                  {isGenerating && <span className="spinner" />}
                  {isGenerating ? 'Writing...' : 'Write my cover letter'}
                  {!isGenerating && <ArrowRight className="h-4 w-4 transition-transform duration-200 ease-settle group-hover:translate-x-1" />}
                </button>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
