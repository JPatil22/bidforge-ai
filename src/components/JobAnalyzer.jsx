import React from 'react';
import {
  Zap,
  HelpCircle,
  Layers,
  Cpu,
  ArrowRight,
  Sparkles,
  ShieldAlert,
  Target,
  Plus
} from 'lucide-react';
import { SAMPLE_JOBS } from '../services/mockData';
import { scoreFit } from '../services/fit';

const SKILL_STYLES = {
  match: { label: 'You have this', className: 'bg-apple-emerald/15 text-apple-emerald border-apple-emerald/30' },
  partial: { label: 'Related', className: 'bg-apple-amber/15 text-apple-amber border-apple-amber/30' },
  gap: { label: 'Not shown', className: 'bg-apple-rose/15 text-apple-rose border-apple-rose/30' }
};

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

  const handleSelectDemo = (demoId) => {
    const isOwnText = jobText.trim() && !SAMPLE_JOBS.some(j => j.text === jobText);
    if (isOwnText && !window.confirm('This replaces the job post you pasted. Continue?')) return;
    const demo = SAMPLE_JOBS.find(j => j.id === demoId);
    if (demo) {
      setJobText(demo.text);
      if (onTriggerToast) {
        onTriggerToast(`Switched to: ${demo.title.slice(0, 40)}...`, 'info');
      }
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-10 pb-20 animate-fade-in">

      {/* Hero Header */}
      <div className="text-center pt-4 pb-2 space-y-3">
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/[0.05] border border-white/[0.08] text-[11px] font-medium text-[#a1a1a6] tracking-tight">
          <Zap className="w-3 h-3 text-white fill-white" />
          <span>Step 1: Job Scan & Requirements Analysis</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#f5f5f7]">
          Win high-paying Upwork jobs<br />with tailored, proof-backed proposals.
        </h1>
        <p className="text-sm text-[#86868b] max-w-xl mx-auto font-normal leading-relaxed">
          Paste any Upwork job post. BidForge spots client red flags, identifies screening questions, and plans your winning proposal.
        </p>

        {/* Apple Segmented Job Switcher */}
        <div className="pt-2 flex justify-center">
          <div className="inline-flex p-1 rounded-full bg-[#18181b]/80 border border-white/[0.08] shadow-inner">
            {SAMPLE_JOBS.map(job => (
              <button
                key={job.id}
                onClick={() => handleSelectDemo(job.id)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium tracking-tight transition-all duration-200 ${jobText === job.text
                    ? 'bg-white text-black font-semibold shadow-sm'
                    : 'text-[#86868b] hover:text-[#f5f5f7]'
                  }`}
              >
                {job.id === 'law-firm-ca' ? '⚖️ CA Law Firm ($25k)' : '🏥 Health Network ($15k)'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Job Text Input Box */}
      <div className="apple-glass-card rounded-2xl p-6 transition-all space-y-4">
        <div className="flex items-center justify-between pb-1 border-b border-white/[0.06]">
          <span className="text-xs font-semibold tracking-tight uppercase text-[#a1a1a6]">
            Upwork Job Post & Client Screening Questions
          </span>
          <span className="text-[11px] font-mono text-[#86868b]">
            {jobText.length.toLocaleString()} characters
          </span>
        </div>

        <textarea
          rows={9}
          aria-label="Upwork job post"
          value={jobText}
          onChange={(e) => setJobText(e.target.value)}
          placeholder="Paste the full Upwork job post here..."
          className="w-full bg-black/40 border border-white/[0.08] rounded-xl p-4 text-xs font-mono text-[#f5f5f7] focus:outline-none focus:border-white/25 leading-relaxed transition-all"
        />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
          <p className="text-xs text-[#86868b]">
            Your job post and portfolio are sent to the AI provider chosen in Settings.{' '}
            <button onClick={onOpenPrivacy} className="min-h-6 underline hover:text-white transition-colors">Privacy</button>
          </p>
          <button
            onClick={onAnalyze}
            disabled={isAnalyzing || !jobText.trim()}
            className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-white hover:bg-[#e5e5e7] disabled:opacity-30 text-black text-xs font-semibold tracking-tight transition-all shadow-[0_2px_12px_rgba(255,255,255,0.15)] flex items-center justify-center space-x-2 shrink-0 active:scale-[0.98]"
          >
            {isAnalyzing ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                <span>Analyzing Job Post...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Analyze Job Post</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Analysis Output Section */}
      {analysis && (
        <div className="space-y-6 animate-fade-in">

          {/* Skills match */}
          {fit && (
            <div className="apple-glass-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-3 pb-1 border-b border-white/[0.06]">
                <div className="flex items-center space-x-2">
                  <Target className="w-4 h-4 text-apple-emerald" />
                  <span className="text-xs font-semibold tracking-tight uppercase text-[#a1a1a6]">
                    Your Skills vs This Job
                  </span>
                </div>
                <span className="text-xs font-semibold text-[#f5f5f7] whitespace-nowrap">
                  {fit.label} · {fit.score}%
                </span>
              </div>

              {isOutdated && (
                <p className="text-xs text-apple-amber">
                  Your portfolio has changed since this check. Analyze the job again to update it.
                </p>
              )}

              <div className="space-y-2">
                {analysis.skills.map((item, idx) => {
                  const style = SKILL_STYLES[item.status];
                  return (
                    <div key={idx} className="p-3 bg-black/40 border border-white/[0.06] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-[#f5f5f7]">{item.skill}</span>
                        {item.importance === 'required' && (
                          <span className="ml-2 text-[10px] text-[#86868b]">Required</span>
                        )}
                        <p className="text-xs text-[#86868b] leading-relaxed">{item.evidence}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${style.className}`}>
                          {style.label}
                        </span>
                        {item.status !== 'match' && (
                          <button
                            onClick={() => onAddSkill(item.skill)}
                            className="px-2.5 py-1 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-[#f5f5f7] border border-white/[0.1] text-[11px] font-medium flex items-center space-x-1 transition-all"
                          >
                            <Plus className="w-3 h-3" />
                            <span>I have this</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] text-[#86868b] leading-relaxed">
                Compared with your Portfolio Vault. Only add skills you really have: your proposal will claim them.
              </p>
            </div>
          )}

          {/* 1. Critical Disqualification Traps */}
          <div className="apple-glass-card rounded-2xl p-6 space-y-4 border-rose-500/20">
            <div className="flex items-center justify-between pb-1 border-b border-white/[0.06]">
              <div className="flex items-center space-x-2">
                <ShieldAlert className="w-4 h-4 text-apple-rose" />
                <span className="text-xs font-semibold tracking-tight uppercase text-apple-rose">
                  Client Red Flags & Requirements ({analysis.traps?.length || 0})
                </span>
              </div>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-apple-rose/10 text-apple-rose border border-apple-rose/20">
                Important Notes
              </span>
            </div>

            {!analysis.traps?.length && (
              <p className="text-xs text-[#86868b]">No hidden requirements found in this post.</p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {analysis.traps?.map((trap, idx) => (
                <div
                  key={idx}
                  className="bg-black/50 border border-white/[0.07] rounded-xl p-4 flex flex-col justify-between space-y-2 hover:border-white/15 transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className={`text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full ${trap.severity === 'CRITICAL'
                          ? 'bg-apple-rose/20 text-apple-rose border border-apple-rose/30'
                          : 'bg-apple-amber/20 text-apple-amber border border-apple-amber/30'
                        }`}>
                        {trap.severity === 'CRITICAL' ? 'Must Mention' : 'Key Preference'}
                      </span>
                    </div>
                    <h3 className="text-xs font-semibold text-[#f5f5f7] tracking-tight">{trap.title}</h3>
                    <p className="text-xs text-[#86868b] leading-relaxed mt-1">
                      {trap.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Project Scope & Architecture Spec Sheet */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* Scope Matrix */}
            <div className="apple-glass-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center space-x-2 pb-1 border-b border-white/[0.06]">
                <Layers className="w-4 h-4 text-[#a1a1a6]" />
                <span className="text-xs font-semibold tracking-tight uppercase text-[#a1a1a6]">
                  Project Scope & Milestones
                </span>
              </div>
              <div className="space-y-2.5">
                {analysis.scopeBuckets?.map((item, idx) => (
                  <div key={idx} className="p-3 bg-black/40 border border-white/[0.06] rounded-xl space-y-0.5">
                    <span className="text-xs font-semibold text-[#f5f5f7] block">{item.name}</span>
                    <p className="text-xs text-[#86868b] leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Architecture Tech Spec */}
            <div className="apple-glass-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center space-x-2 pb-1 border-b border-white/[0.06]">
                <Cpu className="w-4 h-4 text-apple-blue" />
                <span className="text-xs font-semibold tracking-tight uppercase text-[#a1a1a6]">
                  Recommended Tech Stack
                </span>
              </div>
              <div className="space-y-2 text-xs">
                {analysis.recommendedStack?.map((item, idx) => (
                  <div key={idx} className="p-3 bg-black/40 border border-white/[0.06] rounded-xl space-y-0.5">
                    <span className="text-xs font-semibold text-apple-blue block">{item.component}</span>
                    <p className="text-xs text-[#86868b] leading-relaxed">{item.choice}</p>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* 3. Mandatory Screening Questions */}
          <div className="apple-glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-1 border-b border-white/[0.06]">
              <div className="flex items-center space-x-2">
                <HelpCircle className="w-4 h-4 text-apple-amber" />
                <span className="text-xs font-semibold tracking-tight uppercase text-[#a1a1a6]">
                  Client Screening Questions ({analysis.detectedQuestions?.length || 0})
                </span>
              </div>
              <span className="text-[11px] text-[#86868b]">Answer these to stand out from other bids</span>
            </div>

            <div className="space-y-2">
              {(!analysis.detectedQuestions || analysis.detectedQuestions.length === 0) ? (
                <div className="p-4 bg-black/40 border border-white/[0.06] rounded-xl text-center">
                  <p className="text-xs text-[#86868b]">
                    No screening questions in this job post. Your proposal will focus entirely on the main cover letter!
                  </p>
                </div>
              ) : (
                analysis.detectedQuestions.map((q, idx) => (
                  <div key={idx} className="p-3 bg-black/40 border border-white/[0.06] rounded-xl flex items-start space-x-3">
                    <span className="w-5 h-5 rounded-full bg-white/[0.08] text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <p className="text-xs font-medium text-[#f5f5f7] leading-relaxed">{q}</p>
                  </div>
                ))
              )}
            </div>

            {/* Bottom Proceed Action */}
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-white/[0.06]">
              <span className="text-xs text-[#86868b]">
                {isGenerating
                  ? 'Writing your proposal backed by your real portfolio proof...'
                  : 'Ready to write your custom, winning proposal.'}
              </span>
              <button
                onClick={onProceedToProposal}
                disabled={isGenerating || isAnalyzing}
                className="w-full sm:w-auto px-6 py-3 rounded-full bg-white hover:bg-[#e5e5e7] disabled:opacity-50 disabled:cursor-not-allowed text-black text-xs font-semibold tracking-tight shadow-[0_2px_15px_rgba(255,255,255,0.2)] flex items-center justify-center space-x-2 transition-all active:scale-[0.98] shrink-0"
              >
                {isGenerating ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                    <span>Writing Proposal & Answers...</span>
                  </>
                ) : (
                  <>
                    <span>Generate Tailored Proposal & Answers</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
