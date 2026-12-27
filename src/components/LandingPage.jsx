import React, { useState } from 'react';
import { ArrowRight, Check, ChevronDown, X } from 'lucide-react';
import HeroDemo from './HeroDemo';
import Reveal from './Reveal';

const STEPS = [
  {
    title: 'Add your experience',
    text: 'Paste the text of your resume or profile, or give a link to your own site. BidForge picks out your jobs, skills and results, and you can correct anything it got wrong.'
  },
  {
    title: 'Paste the job post',
    text: 'You see how you match, what the letter has to cover, and the small instructions people miss, such as "tell us about a time..." or "one Saturday a month".'
  },
  {
    title: 'Edit your cover letter and send it',
    text: 'The letter is written from the experience you added. Where a real example is missing, it leaves a marked gap for you to fill in.'
  }
];

const USES = [
  {
    title: 'Job applications',
    text: 'A cover letter with a greeting and sign-off, built around the past work that fits the role. You also get answers to any questions in the post, and practice questions for the interview.'
  },
  {
    title: 'Upwork proposals',
    text: "BidForge is an Upwork proposal generator too. Paste a client's post and you get a shorter letter that gets to the point in its first two lines, an answer for each screening question, and a suggested price."
  }
];

const FAQS = [
  {
    q: 'Is this AI cover letter generator really free?',
    a: "Yes. There is no paid plan, no sign-up and no card. There is a shared daily limit, so on a busy day you may have to come back tomorrow or use your own AI key in Settings."
  },
  {
    q: 'Will it sound like AI wrote it?',
    a: "It is told to avoid the usual giveaways: stock openings, buzzwords and praise for the company. No tool can promise that a letter will pass an AI detector, though. Changing a line or two in your own words is the best fix, and it makes the letter better anyway."
  },
  {
    q: 'Is it okay to use AI for a cover letter?',
    a: "Many people do, but some employers ask you not to, so check the post first. Treat the letter as a draft: read every line, fix what isn't quite you, and make sure you could back it up in an interview. If a post asks whether you used AI, BidForge leaves that answer to you."
  },
  {
    q: 'Will it make up experience I do not have?',
    a: "It is built not to. It writes from what you add, tells you which skills the job wants that you haven't shown, and says so plainly in the letter when it matters. AI can still slip, so read the letter before you send it."
  },
  {
    q: 'Can it write a cover letter from my resume and a job description?',
    a: 'Yes, that is what it needs: paste the text of your resume once, then paste a job description each time you apply. Your resume text stays saved in your browser for next time.'
  },
  {
    q: 'Why not just use ChatGPT?',
    a: 'You can, if you tell it what to look for each time. BidForge checks the post for instructions and conditions first, compares them with your experience, and only then writes the letter, so you can see what it is based on.'
  }
];

function Faq({ faq, isOpen, onToggle, id }) {
  return (
    <div className="border-b border-line">
      <h3>
        <button
          onClick={onToggle}
          aria-expanded={isOpen}
          aria-controls={id}
          className="group flex w-full items-center justify-between gap-4 py-5 text-left text-base font-semibold"
        >
          <span>{faq.q}</span>
          <ChevronDown className={`h-5 w-5 shrink-0 text-muted transition duration-300 ease-settle group-hover:text-ink ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      </h3>
      <div id={id} className={`expander ${isOpen ? 'is-open' : ''}`}>
        <div>
          <p className="max-w-[65ch] pb-5 text-[15px] leading-relaxed text-muted">{faq.a}</p>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage({ onLaunchApp, onSelectSampleJob }) {
  const [openFaq, setOpenFaq] = useState(null);

  return (
    <div className="mx-auto max-w-5xl space-y-24 pb-24 sm:space-y-32 sm:pb-32">
      <section className="pt-12 sm:pt-20">
        <h1 className="max-w-4xl animate-rise text-[2.5rem] font-extrabold leading-[1.08] tracking-[-0.03em] sm:text-6xl">
          Free AI cover letter generator that sticks to your real experience
        </h1>
        <p className="mt-5 max-w-[56ch] animate-rise text-lg leading-relaxed text-muted wait-60">
          Paste your resume and a job post. BidForge finds what the employer is really asking for, shows how you match,
          and writes a cover letter from work you've actually done. No sign-up.
        </p>
        <div className="mt-8 flex animate-rise flex-col gap-3 wait-120 sm:flex-row">
          <button onClick={() => onLaunchApp('job')} className="btn btn-primary group px-6 py-3 text-[15px]">
            Write my cover letter
            <ArrowRight className="h-4 w-4 transition-transform duration-200 ease-settle group-hover:translate-x-1" />
          </button>
          <button
            onClick={() => {
              onSelectSampleJob('support-lead');
              onLaunchApp('job');
            }}
            className="btn btn-quiet px-6 py-3 text-[15px]"
          >
            Try a sample job
          </button>
        </div>

        <div className="mt-14 animate-rise wait-240 sm:mt-16">
          <HeroDemo />
        </div>
      </section>

      <section className="grid gap-10 md:grid-cols-[1fr_1.6fr]">
        <Reveal>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl md:sticky md:top-24">How to write a cover letter from your resume and a job post</h2>
        </Reveal>
        <ol>
          {STEPS.map((step, i) => (
            <li key={step.title}>
              <Reveal delay={i * 60} className="flex gap-5 border-t border-line py-6">
                <span aria-hidden="true" className="w-6 shrink-0 text-lg font-bold tabular-nums text-accent">{i + 1}</span>
                <div>
                  <h3 className="text-lg font-bold tracking-tight">{step.title}</h3>
                  <p className="mt-1.5 max-w-[58ch] text-[15px] leading-relaxed text-muted">{step.text}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <Reveal>
          <h2 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">Same job, two very different first lines</h2>
          <p className="mt-3 max-w-[56ch] text-base leading-relaxed text-muted">
            Both are for the support job above. Only one of them does what the post asked.
          </p>
        </Reveal>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <Reveal className="card flex flex-col">
            <h3 className="flex items-center gap-2 text-base font-bold"><X className="h-5 w-5 text-bad" /> A generic AI cover letter</h3>
            <p className="mt-4 flex-1 text-[15px] leading-relaxed text-muted">
              "I am writing to express my strong interest in the Customer Support Team Lead position. As a highly motivated
              professional with excellent communication skills, I am confident I would be a valuable asset..."
            </p>
            <p className="mt-5 rounded-xl bg-bad-soft px-4 py-3 text-sm font-medium text-bad">
              It could be for any company, and the story they asked for is missing.
            </p>
          </Reveal>
          <Reveal delay={120} className="card flex flex-col">
            <h3 className="flex items-center gap-2 text-base font-bold"><Check className="h-5 w-5 text-good" /> Written from real experience</h3>
            <p className="mt-4 flex-1 text-[15px] leading-relaxed">
              "A customer once called me the night before a hike, with a tent that had arrived without poles. I stayed on the
              phone until we'd found a shop near her that had a set. That's the part of support I like, and it's what I trained my team to do..."
            </p>
            <p className="mt-5 rounded-xl bg-good-soft px-4 py-3 text-sm font-medium text-good">
              It opens with the story they won't read on without.
            </p>
          </Reveal>
        </div>
      </section>

      <section>
        <Reveal>
          <h2 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">For job applications and Upwork proposals</h2>
          <p className="mt-3 max-w-[56ch] text-base leading-relaxed text-muted">
            BidForge can tell which kind of post you pasted, and writes to suit it.
          </p>
        </Reveal>
        <div className="mt-8 grid gap-x-10 gap-y-8 md:grid-cols-2">
          {USES.map((use, i) => (
            <Reveal key={use.title} delay={i * 60} className="border-t border-line pt-6">
              <h3 className="text-lg font-bold tracking-tight">{use.title}</h3>
              <p className="mt-1.5 max-w-[58ch] text-[15px] leading-relaxed text-muted">{use.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-[1fr_1.6fr] md:gap-10">
        <Reveal>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Questions</h2>
        </Reveal>
        <Reveal className="border-t border-line">
          {FAQS.map((faq, i) => (
            <Faq key={faq.q} id={`faq-${i}`} faq={faq} isOpen={openFaq === i} onToggle={() => setOpenFaq(openFaq === i ? null : i)} />
          ))}
        </Reveal>
      </section>

      <Reveal className="rounded-3xl bg-accent px-6 py-14 text-center text-white sm:py-20">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Got a job post open right now?</h2>
        <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-white/90">
          Paste it in, see how you match, and get your cover letter. No sign-up.
        </p>
        <button onClick={() => onLaunchApp('job')} className="btn group mt-7 bg-white px-6 py-3 text-[15px] text-accent hover:bg-accent-soft focus-visible:outline-white">
          Write my cover letter
          <ArrowRight className="h-4 w-4 transition-transform duration-200 ease-settle group-hover:translate-x-1" />
        </button>
      </Reveal>
    </div>
  );
}
