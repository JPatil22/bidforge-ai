import React, { useState } from 'react';
import { 
  Zap, 
  AlertOctagon, 
  HelpCircle, 
  CheckCircle2, 
  Layers, 
  Cpu, 
  ArrowRight, 
  Sparkles, 
  ShieldAlert,
  Clock,
  MapPin,
  DollarSign
} from 'lucide-react';
import { SAMPLE_JOBS } from '../services/mockData';

export default function JobAnalyzer({ 
  jobText, 
  setJobText, 
  analysis, 
  isAnalyzing, 
  isGenerating,
  onAnalyze, 
  onProceedToProposal,
  onTriggerToast 
}) {
  const [selectedDemo, setSelectedDemo] = useState('law-firm-ca');

  const handleSelectDemo = (demoId) => {
    setSelectedDemo(demoId);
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
          <span>Stage 1: Job Deconstruction & Trap Detection</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#f5f5f7]">
          Smarter than basic AI.<br />Safer than human oversight.
        </h1>
        <p className="text-sm text-[#86868b] max-w-xl mx-auto font-normal leading-relaxed">
          Paste any complex Upwork job. BidForge extracts hidden client traps, isolates mandatory screening questions, and plans a production architecture.
        </p>

        {/* Apple Segmented Job Switcher */}
        <div className="pt-2 flex justify-center">
          <div className="inline-flex p-1 rounded-full bg-[#18181b]/80 border border-white/[0.08] shadow-inner">
            {SAMPLE_JOBS.map(job => (
              <button
                key={job.id}
                onClick={() => handleSelectDemo(job.id)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium tracking-tight transition-all duration-200 ${
                  selectedDemo === job.id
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
          <span className="text-[11px] font-mono text-[#6e6e73]">
            {jobText.length.toLocaleString()} characters
          </span>
        </div>

        <textarea
          rows={9}
          value={jobText}
          onChange={(e) => setJobText(e.target.value)}
          placeholder="Paste the full Upwork job post here..."
          className="w-full bg-black/40 border border-white/[0.08] rounded-xl p-4 text-xs font-mono text-[#f5f5f7] focus:outline-none focus:border-white/25 leading-relaxed transition-all"
        />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
          <p className="text-xs text-[#86868b]">
            Screening questions are auto-detected and separated for 1-click submission.
          </p>
          <button
            onClick={onAnalyze}
            disabled={isAnalyzing || !jobText.trim()}
            className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-white hover:bg-[#e5e5e7] disabled:opacity-30 text-black text-xs font-semibold tracking-tight transition-all shadow-[0_2px_12px_rgba(255,255,255,0.15)] flex items-center justify-center space-x-2 shrink-0 active:scale-[0.98]"
          >
            {isAnalyzing ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                <span>Deconstructing Post...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Deconstruct & Detect Traps</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Analysis Output Section */}
      {analysis && (
        <div className="space-y-6 animate-fade-in">
          
          {/* 1. Critical Disqualification Traps */}
          <div className="apple-glass-card rounded-2xl p-6 space-y-4 border-rose-500/20">
            <div className="flex items-center justify-between pb-1 border-b border-white/[0.06]">
              <div className="flex items-center space-x-2">
                <ShieldAlert className="w-4 h-4 text-apple-rose" />
                <span className="text-xs font-semibold tracking-tight uppercase text-apple-rose">
                  Disqualification Traps & Litmus Tests Detected ({analysis.traps?.length || 0})
                </span>
              </div>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-apple-rose/10 text-apple-rose border border-apple-rose/20">
                Lethal Errors Flagged
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {analysis.traps?.map((trap, idx) => (
                <div
                  key={idx}
                  className="bg-black/50 border border-white/[0.07] rounded-xl p-4 flex flex-col justify-between space-y-2 hover:border-white/15 transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className={`text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full ${
                        trap.severity === 'CRITICAL' 
                          ? 'bg-apple-rose/20 text-apple-rose border border-apple-rose/30' 
                          : 'bg-apple-amber/20 text-apple-amber border border-apple-amber/30'
                      }`}>
                        {trap.severity} TRAP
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
                  Executive Scope & Milestones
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
                  Production Architecture Blueprint
                </span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="p-2.5 bg-black/40 border border-white/[0.06] rounded-xl flex items-center justify-between">
                  <span className="text-[#86868b] text-[11px]">System of Record:</span>
                  <span className="font-medium text-[#f5f5f7]">{analysis.recommendedStack?.database}</span>
                </div>
                <div className="p-2.5 bg-black/40 border border-white/[0.06] rounded-xl flex items-center justify-between">
                  <span className="text-[#86868b] text-[11px]">Critical Logic:</span>
                  <span className="font-medium text-apple-emerald">{analysis.recommendedStack?.dateEngine}</span>
                </div>
                <div className="p-2.5 bg-black/40 border border-white/[0.06] rounded-xl flex items-center justify-between">
                  <span className="text-[#86868b] text-[11px]">Orchestration:</span>
                  <span className="font-medium text-[#f5f5f7]">{analysis.recommendedStack?.orchestration}</span>
                </div>
                <div className="p-2.5 bg-black/40 border border-white/[0.06] rounded-xl flex items-center justify-between">
                  <span className="text-[#86868b] text-[11px]">Model & Schemas:</span>
                  <span className="font-medium text-[#f5f5f7]">{analysis.recommendedStack?.llmLayer}</span>
                </div>
                <div className="p-2.5 bg-black/40 border border-white/[0.06] rounded-xl flex items-center justify-between">
                  <span className="text-[#86868b] text-[11px]">Approval Portal:</span>
                  <span className="font-medium text-apple-blue">{analysis.recommendedStack?.approvalUI}</span>
                </div>
              </div>
            </div>

          </div>

          {/* 3. Mandatory Screening Questions */}
          <div className="apple-glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-1 border-b border-white/[0.06]">
              <div className="flex items-center space-x-2">
                <HelpCircle className="w-4 h-4 text-apple-amber" />
                <span className="text-xs font-semibold tracking-tight uppercase text-[#a1a1a6]">
                  Detected Client Screening Questions ({analysis.detectedQuestions?.length || 0})
                </span>
              </div>
              <span className="text-[11px] text-[#86868b]">Shortlisting happens here</span>
            </div>

            <div className="space-y-2">
              {analysis.detectedQuestions?.map((q, idx) => (
                <div key={idx} className="p-3 bg-black/40 border border-white/[0.06] rounded-xl flex items-start space-x-3">
                  <span className="w-5 h-5 rounded-full bg-white/[0.08] text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <p className="text-xs font-medium text-[#f5f5f7] leading-relaxed">{q}</p>
                </div>
              ))}
            </div>

            {/* Bottom Proceed Action */}
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-white/[0.06]">
              <span className="text-xs text-[#86868b]">
                {isGenerating 
                  ? 'Synthesizing with AI (grounding in portfolio proof & traps)...' 
                  : 'Ready to build your complete, winning Upwork deal package.'}
              </span>
              <button
                onClick={onProceedToProposal}
                disabled={isGenerating || isAnalyzing}
                className="w-full sm:w-auto px-6 py-3 rounded-full bg-white hover:bg-[#e5e5e7] disabled:opacity-50 disabled:cursor-not-allowed text-black text-xs font-semibold tracking-tight shadow-[0_2px_15px_rgba(255,255,255,0.2)] flex items-center justify-center space-x-2 transition-all active:scale-[0.98] shrink-0"
              >
                {isGenerating ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                    <span>Synthesizing Proposal & Answers...</span>
                  </>
                ) : (
                  <>
                    <span>Generate Grounded Proposal & Answers</span>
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
