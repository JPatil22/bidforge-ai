import React, { useState } from 'react';
import { 
  Copy, 
  Check, 
  Sparkles, 
  FileText, 
  DollarSign, 
  Calendar, 
  HelpCircle, 
  RefreshCw,
  Download,
  BookOpen,
  Lightbulb,
  MessageSquare
} from 'lucide-react';

export default function ProposalStudio({ 
  proposal, 
  isGenerating, 
  onRegenerate, 
  analysis,
  onTriggerToast 
}) {
  const [copiedKey, setCopiedKey] = useState(null);
  const [coverLetterText, setCoverLetterText] = useState(proposal?.coverLetter || '');
  const [answers, setAnswers] = useState(proposal?.questionAnswers || []);
  const [laymanTab, setLaymanTab] = useState('overview');

  React.useEffect(() => {
    if (proposal) {
      setCoverLetterText(proposal.coverLetter || '');
      setAnswers(proposal.questionAnswers || []);
    }
  }, [proposal]);

  const handleCopy = (text, key, label) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    if (onTriggerToast) {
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
    if (onTriggerToast) {
      onTriggerToast('Downloaded proposal as Markdown (.md)', 'info');
    }
  };

  const handleAnswerChange = (index, newAnswer) => {
    const updated = [...answers];
    updated[index] = { ...updated[index], answer: newAnswer };
    setAnswers(updated);
  };

  if (!proposal && isGenerating) {
    return (
      <div className="max-w-2xl mx-auto py-24 text-center space-y-5 animate-fade-in">
        <div className="w-16 h-16 rounded-full bg-white/[0.04] border border-white/[0.08] text-white flex items-center justify-center mx-auto shadow-inner">
          <div className="w-7 h-7 border-2 border-white/20 border-t-white rounded-full animate-spin" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-semibold tracking-tight text-[#f5f5f7]">
            Synthesizing Grounded Proposal & Answers...
          </h2>
          <p className="text-xs text-[#86868b] max-w-md mx-auto leading-relaxed">
            Extracting client pitfalls, grounding claims in your verified portfolio proof, and generating high-conversion answers.
          </p>
        </div>
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-[11px] text-[#a1a1a6]">
          <Sparkles className="w-3.5 h-3.5 text-apple-emerald animate-pulse" />
          <span>AI model reasoning in progress (takes ~10–15s)</span>
        </div>
      </div>
    );
  }

  if (!proposal && !isGenerating) {
    return (
      <div className="max-w-2xl mx-auto py-24 text-center space-y-4 animate-fade-in">
        <div className="w-14 h-14 rounded-full bg-white/[0.04] border border-white/[0.08] text-white flex items-center justify-center mx-auto shadow-inner">
          <FileText className="w-6 h-6 text-[#a1a1a6]" />
        </div>
        <h2 className="text-xl font-semibold tracking-tight text-[#f5f5f7]">
          No proposal generated yet.
        </h2>
        <p className="text-xs text-[#86868b] max-w-sm mx-auto leading-relaxed">
          Open the Job Scanner first, deconstruct the posting, and tap <strong>Generate Grounded Proposal</strong> to synthesize your portfolio proof into winning answers.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20 animate-fade-in">
      
      {/* Top Header */}
      <div className="text-center pt-4 pb-2 space-y-3">
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/[0.05] border border-white/[0.08] text-[11px] font-medium text-[#a1a1a6] tracking-tight">
          <Sparkles className="w-3 h-3 text-apple-emerald" />
          <span>Stage 2: Production-Ready Deal Package</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#f5f5f7]">
          Grounded Proposal & Answers.
        </h1>
        <p className="text-sm text-[#86868b] max-w-xl mx-auto font-normal leading-relaxed">
          Engineered to pass every client filter, avoid malpractice traps, and provide exact answers for each Upwork submission box.
        </p>

        {/* Global Action Bar */}
        <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
          <button
            onClick={onRegenerate}
            disabled={isGenerating}
            className="px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.1] text-xs font-medium text-[#f5f5f7] border border-white/[0.08] flex items-center space-x-1.5 transition-all"
          >
            <RefreshCw className={`w-3 h-3 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>Regenerate</span>
          </button>

          <button
            onClick={handleDownloadMarkdown}
            className="px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.1] text-xs font-medium text-[#f5f5f7] border border-white/[0.08] flex items-center space-x-1.5 transition-all"
          >
            <Download className="w-3 h-3" />
            <span>Export Markdown</span>
          </button>

          <button
            onClick={handleCopyFull}
            className="px-4 py-1.5 rounded-full bg-white hover:bg-[#e5e5e7] text-black text-xs font-semibold tracking-tight flex items-center space-x-1.5 transition-all shadow-[0_2px_10px_rgba(255,255,255,0.15)] active:scale-[0.98]"
          >
            {copiedKey === 'full' ? (
              <>
                <Check className="w-3.5 h-3.5 text-apple-emerald" />
                <span>Copied All!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Entire Package</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* APPLE FROSTED CARD: PROPOSAL IN LAYMAN'S TERMS */}
      {proposal?.laymanSummary && (
        <div className="apple-glass-card rounded-2xl p-6 space-y-4 border-indigo-500/20">
          <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
            <div className="flex items-center space-x-2">
              <div className="w-6 h-6 rounded-full bg-white/[0.08] text-white flex items-center justify-center">
                <BookOpen className="w-3.5 h-3.5 text-apple-blue" />
              </div>
              <span className="text-xs font-semibold tracking-tight uppercase text-[#f5f5f7]">
                What This Proposal Is About (In Layman's Terms)
              </span>
            </div>
            
            <button
              onClick={() => {
                const summaryText = `THE ELEVATOR PITCH:\n${proposal.laymanSummary.pitchInOneSentence}\n\nWHAT WE ARE BUILDING:\n` +
                  proposal.laymanSummary.keyPillars.map(p => `${p.title}: ${p.desc}`).join('\n') +
                  `\n\nWHY THIS BEATS OTHER BIDS:\n${proposal.laymanSummary.whyThisWins}`;
                handleCopy(summaryText, 'layman', 'Plain English Summary');
              }}
              className="px-3 py-1 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-[#f5f5f7] border border-white/[0.1] text-xs font-medium flex items-center space-x-1.5 transition-all"
            >
              {copiedKey === 'layman' ? <Check className="w-3 h-3 text-apple-emerald" /> : <Copy className="w-3 h-3" />}
              <span>{copiedKey === 'layman' ? 'Copied' : 'Copy Plain Summary'}</span>
            </button>
          </div>

          {/* 1-Sentence Elevator Pitch */}
          <div className="p-3.5 bg-black/50 border border-white/[0.08] rounded-xl">
            <span className="text-[10px] font-mono uppercase tracking-wider text-apple-blue block mb-1">
              THE 1-SENTENCE ELEVATOR PITCH:
            </span>
            <p className="text-xs text-[#f5f5f7] leading-relaxed font-medium">
              "{proposal.laymanSummary.pitchInOneSentence}"
            </p>
          </div>

          {/* Sub Segmented Controls */}
          <div className="flex items-center space-x-2 pt-1">
            <div className="inline-flex p-1 rounded-full bg-black/40 border border-white/[0.08]">
              <button
                onClick={() => setLaymanTab('overview')}
                className={`px-3 py-1 rounded-full text-xs font-medium tracking-tight transition-all ${
                  laymanTab === 'overview' ? 'bg-white text-black font-semibold' : 'text-[#86868b] hover:text-[#f5f5f7]'
                }`}
              >
                4 Core Building Blocks
              </button>
              <button
                onClick={() => setLaymanTab('strategy')}
                className={`px-3 py-1 rounded-full text-xs font-medium tracking-tight transition-all ${
                  laymanTab === 'strategy' ? 'bg-white text-black font-semibold' : 'text-[#86868b] hover:text-[#f5f5f7]'
                }`}
              >
                Why This Beats Other Bids
              </button>
              <button
                onClick={() => setLaymanTab('interview')}
                className={`px-3 py-1 rounded-full text-xs font-medium tracking-tight transition-all ${
                  laymanTab === 'interview' ? 'bg-white text-black font-semibold' : 'text-[#86868b] hover:text-[#f5f5f7]'
                }`}
              >
                Client Interview Cheat Sheet
              </button>
            </div>
          </div>

          {/* Tab 1: 4 Core Building Blocks */}
          {laymanTab === 'overview' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 animate-fade-in">
              {proposal.laymanSummary.keyPillars.map((p, idx) => (
                <div key={idx} className="p-3 bg-black/40 border border-white/[0.06] rounded-xl space-y-1">
                  <span className="text-xs font-semibold text-apple-blue block">{p.title}</span>
                  <p className="text-xs text-[#86868b] leading-relaxed">{p.desc}</p>
                </div>
              ))}
            </div>
          )}

          {/* Tab 2: Why This Wins */}
          {laymanTab === 'strategy' && (
            <div className="p-4 bg-black/40 border border-white/[0.06] rounded-xl space-y-2 pt-3 animate-fade-in">
              <div className="flex items-center space-x-2">
                <Lightbulb className="w-4 h-4 text-apple-amber" />
                <span className="text-xs font-semibold text-[#f5f5f7]">The Strategic Winning Angle</span>
              </div>
              <p className="text-xs text-[#a1a1a6] leading-relaxed">
                {proposal.laymanSummary.whyThisWins}
              </p>
            </div>
          )}

          {/* Tab 3: Client Interview Cheat Sheet */}
          {laymanTab === 'interview' && (
            <div className="space-y-2.5 pt-1 animate-fade-in">
              {proposal.laymanSummary.interviewCheatSheet.map((item, idx) => (
                <div key={idx} className="p-3 bg-black/40 border border-white/[0.06] rounded-xl space-y-1">
                  <span className="text-xs font-semibold text-apple-amber block">Q: {item.q}</span>
                  <p className="text-xs text-[#f5f5f7] leading-relaxed"><strong>How to reply on Zoom:</strong> {item.a}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Pricing & Upsell Intelligence */}
      {proposal?.pricingRecommendation && (
        <div className="apple-glass-card rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-start space-x-3">
            <div className="p-2 rounded-xl bg-white/[0.06] border border-white/[0.08] text-white shrink-0">
              <DollarSign className="w-4 h-4 text-apple-blue" />
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase text-[#86868b] tracking-wider block">Recommended Quote</span>
              <p className="text-xs font-semibold text-[#f5f5f7] mt-0.5">
                {proposal.pricingRecommendation.model}
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <div className="p-2 rounded-xl bg-white/[0.06] border border-white/[0.08] text-white shrink-0">
              <Calendar className="w-4 h-4 text-apple-emerald" />
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase text-[#86868b] tracking-wider block">Ongoing Retainer Upsell</span>
              <p className="text-xs font-semibold text-[#30d158] mt-0.5">
                {proposal.pricingRecommendation.ongoingMaintenance}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Cover Letter Section */}
      <div className="apple-glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between pb-1 border-b border-white/[0.06]">
          <div className="flex items-center space-x-2">
            <FileText className="w-4 h-4 text-white" />
            <span className="text-xs font-semibold tracking-tight uppercase text-[#a1a1a6]">
              Upwork Cover Letter Field
            </span>
          </div>
          
          <div className="flex items-center space-x-2.5">
            <span className="text-[11px] font-mono text-[#6e6e73]">
              {coverLetterText.split(/\s+/).filter(Boolean).length} words
            </span>
            <button
              onClick={() => handleCopy(coverLetterText, 'cover', 'Cover Letter')}
              className="px-3 py-1 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-[#f5f5f7] border border-white/[0.1] text-xs font-medium flex items-center space-x-1.5 transition-all"
            >
              {copiedKey === 'cover' ? <Check className="w-3 h-3 text-apple-emerald" /> : <Copy className="w-3 h-3" />}
              <span>{copiedKey === 'cover' ? 'Copied' : 'Copy Field'}</span>
            </button>
          </div>
        </div>

        <textarea
          rows={11}
          value={coverLetterText}
          onChange={(e) => setCoverLetterText(e.target.value)}
          className="w-full bg-black/40 border border-white/[0.08] rounded-xl p-4 text-xs font-mono text-[#f5f5f7] focus:outline-none focus:border-white/25 leading-relaxed transition-all"
        />
      </div>

      {/* Upwork Screening Questions Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center space-x-2">
            <HelpCircle className="w-4 h-4 text-apple-amber" />
            <span className="text-xs font-semibold tracking-tight uppercase text-[#a1a1a6]">
              Upwork Screening Question Fields ({answers.length})
            </span>
          </div>
          <span className="text-[11px] text-[#6e6e73]">Separated for 1-click pasting</span>
        </div>

        <div className="space-y-4">
          {answers.map((item, idx) => (
            <div key={idx} className="apple-glass-card rounded-2xl p-5 space-y-3 hover:border-white/15 transition-all">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start space-x-2.5">
                  <span className="w-5 h-5 rounded-full bg-white/[0.08] text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <h3 className="text-xs font-semibold text-[#f5f5f7] tracking-tight leading-snug">
                    {item.question}
                  </h3>
                </div>

                <button
                  onClick={() => handleCopy(item.answer, `q_${idx}`, `Question ${idx + 1}`)}
                  className="px-3 py-1 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-[#f5f5f7] border border-white/[0.1] text-xs font-medium flex items-center space-x-1 transition-all shrink-0"
                >
                  {copiedKey === `q_${idx}` ? <Check className="w-3 h-3 text-apple-emerald" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === `q_${idx}` ? 'Copied' : `Copy Q${idx + 1}`}</span>
                </button>
              </div>

              <textarea
                rows={5}
                value={item.answer}
                onChange={(e) => handleAnswerChange(idx, e.target.value)}
                className="w-full bg-black/40 border border-white/[0.08] rounded-xl p-3 text-xs font-mono text-[#f5f5f7] focus:outline-none focus:border-white/25 leading-relaxed transition-all"
              />
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
