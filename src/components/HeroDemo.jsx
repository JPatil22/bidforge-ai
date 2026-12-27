import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';

// Plays once: each phrase is highlighted, what it means appears beside it, then the opening line is written.
// The phrases come from the law firm sample job.
const FINDINGS = [
  { title: 'Show where a person signs off', detail: 'They want approval before anything is sent.' },
  { title: "Lead with custom builds", detail: 'No-code experience alone rules you out.' },
  { title: 'Name two similar projects', detail: 'Taken from the portfolio you add.' }
];
const markAt = (step) => ({ animationDelay: `${600 + step * 1000}ms` });
const findingAt = (step) => ({ animationDelay: `${1000 + step * 1000}ms` });

export default function HeroDemo() {
  const [run, setRun] = useState(0);

  return (
    <div className="card p-0 text-left sm:p-0">
      <div key={run} className="grid md:grid-cols-2">
        <div className="border-b border-line p-5 sm:p-7 md:border-b-0 md:border-r">
          <h2 className="mb-3 text-sm font-semibold text-muted">The job post</h2>
          <p className="text-[15px] leading-7">
            Work would be performed for a growing California law firm. We want one connected system, with an AI
            assistant doing the drafting and <mark className="sweep" style={markAt(0)}>a person approving before anything goes out</mark>.
          </p>
          <p className="mt-3 text-[15px] leading-7">
            If your experience is <mark className="sweep" style={markAt(1)}>no-code plumbing with an LLM called once at the end</mark>,
            this is not the right fit.
          </p>
          <p className="mt-3 text-[15px] leading-7">
            Needed from you: <mark className="sweep" style={markAt(2)}>two examples of comparable builds</mark>, with links or real detail.
          </p>
        </div>

        <div className="p-5 sm:p-7">
          <h2 className="mb-3 text-sm font-semibold text-muted">What to put in your bid</h2>
          <ul className="space-y-3">
            {FINDINGS.map((finding, i) => (
              <li key={finding.title} style={findingAt(i)} className="flex animate-rise gap-3">
                <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-accent" />
                <span>
                  <span className="block text-[15px] font-semibold">{finding.title}</span>
                  <span className="block text-sm text-muted">{finding.detail}</span>
                </span>
              </li>
            ))}
          </ul>
          <div style={findingAt(3)} className="panel mt-5 animate-rise">
            <h2 className="mb-1.5 text-sm font-semibold text-muted">Your opening line</h2>
            <p className="text-[15px] leading-relaxed">
              You want a person to approve everything, so I'd build that step first: the AI drafts, your team signs off, then it sends.
            </p>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-line px-5 py-3 text-[13px] text-muted sm:px-7">
        <span>An example, using our law firm sample job</span>
        <button onClick={() => setRun(run + 1)} className="group inline-flex min-h-6 items-center gap-1.5 font-semibold transition-colors hover:text-ink">
          <RotateCcw className="h-3.5 w-3.5 transition-transform duration-500 ease-settle group-hover:-rotate-180" />
          Replay
        </button>
      </div>
    </div>
  );
}
