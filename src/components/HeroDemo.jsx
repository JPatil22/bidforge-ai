import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';

// Plays once: each phrase is highlighted, what it means appears beside it, then the opening line is written.
// The phrases come from the support lead sample job. The .wait-* delays are in index.css.
const FINDINGS = [
  { title: 'Sound like yourself', detail: 'A stiff, formal letter is the script they mean.', wait: 'wait-1000' },
  { title: 'Tell one true story', detail: "Leave it out and they won't read the rest.", wait: 'wait-2000' },
  { title: 'Answer the Saturday question', detail: 'Only you know this, so you fill it in.', wait: 'wait-3000' }
];

export default function HeroDemo() {
  const [run, setRun] = useState(0);

  return (
    <div className="card p-0 text-left sm:p-0">
      <div key={run} className="grid md:grid-cols-2">
        <div className="border-b border-line p-5 sm:p-7 md:border-b-0 md:border-r">
          <h2 className="mb-3 text-sm font-semibold text-muted">The job post</h2>
          <p className="text-[15px] leading-7">
            You'll lead a support team of six. We are <mark className="sweep wait-600">not looking for someone who reads from a script</mark>.
          </p>
          <p className="mt-3 text-[15px] leading-7">
            In the letter, tell us about <mark className="sweep wait-1600">a time you turned an unhappy customer around</mark>.
            We don't read applications that leave this out.
          </p>
          <p className="mt-3 text-[15px] leading-7">
            You are able to work <mark className="sweep wait-2600">one Saturday a month</mark>.
          </p>
        </div>

        <div className="p-5 sm:p-7">
          <h2 className="mb-3 text-sm font-semibold text-muted">What your letter must cover</h2>
          <ul className="space-y-3">
            {FINDINGS.map(finding => (
              <li key={finding.title} className={`flex animate-rise gap-3 ${finding.wait}`}>
                <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-accent" />
                <span>
                  <span className="block text-[15px] font-semibold">{finding.title}</span>
                  <span className="block text-sm text-muted">{finding.detail}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="panel mt-5 animate-rise wait-4000">
            <h2 className="mb-1.5 text-sm font-semibold text-muted">Your first lines</h2>
            <p className="text-[15px] leading-relaxed">
              A customer once called me the night before a hike, with a tent that had arrived without poles. I stayed on the phone until we'd found a shop near her that had a set.
            </p>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 border-t border-line px-5 py-3 text-[13px] text-muted sm:px-7">
        <span>An example, with a made-up job and applicant</span>
        <button onClick={() => setRun(run + 1)} className="group inline-flex min-h-6 items-center gap-1.5 font-semibold transition-colors hover:text-ink">
          <RotateCcw className="h-3.5 w-3.5 transition-transform duration-500 ease-settle group-hover:-rotate-180" />
          Replay
        </button>
      </div>
    </div>
  );
}
