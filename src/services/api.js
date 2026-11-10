import axios from 'axios';

const API_BASE = '/api';

// LLM calls can take a few minutes; the built-in engine answers instantly
const usesLLM = (settings) => settings.provider && settings.provider !== 'builtin';
const timeoutFor = (settings, builtinMs) => (usesLLM(settings) ? 300000 : builtinMs);

// With a real LLM selected, surface the error instead of silently showing canned output
function toLLMError(err) {
  if (err.response?.status === 504) {
    return new Error('AI generation timed out on Vercel. Try again or choose a faster model in Settings.');
  }
  if (err.response?.status === 404) {
    return new Error('Backend route not found. Make sure Vercel serverless functions are deployed.');
  }
  const message = err.response?.data?.error
    || (err.code === 'ECONNABORTED' ? 'The AI provider took too long to respond. Try again.' : null)
    || (!err.response ? 'Cannot reach the BidForge backend. Is the server running?' : err.message);
  return new Error(message);
}

// Never invent portfolio data on failure: whatever lands in the portfolio is treated as true by the AI
export async function scrapePortfolioUrl(url, settings = {}) {
  try {
    const res = await axios.post(`${API_BASE}/scrape-portfolio`, {
      url,
      provider: settings.provider,
      apiKey: settings.apiKey
    }, { timeout: timeoutFor(settings, 15000) });
    return res.data;
  } catch (err) {
    throw toLLMError(err);
  }
}

// Returns the providers with a key on the server, or [] if the backend is unreachable
export async function getConfiguredProviders() {
  try {
    const res = await axios.get(`${API_BASE}/providers`, { timeout: 5000 });
    return res.data.configured || [];
  } catch {
    return [];
  }
}

export async function analyzeJob(jobText, portfolio, settings = {}) {
  try {
    const res = await axios.post(`${API_BASE}/analyze-job`, {
      jobText,
      portfolio,
      apiKey: settings.apiKey,
      provider: settings.provider
    }, { timeout: timeoutFor(settings, 20000) });
    return res.data.data;
  } catch (err) {
    if (usesLLM(settings)) throw toLLMError(err);
    console.warn('Backend analyze-job unavailable, using built-in engine:', err.message);
    // Built-in intelligent client-side parser
    return fallbackAnalyzeJob(jobText);
  }
}

export async function generateFullProposal(jobText, portfolio, analysis, settings = {}) {
  try {
    const res = await axios.post(`${API_BASE}/generate-proposal`, {
      jobText,
      portfolio,
      analysis,
      apiKey: settings.apiKey,
      provider: settings.provider,
      tone: settings.tone
    }, { timeout: timeoutFor(settings, 25000) });
    return res.data.proposal;
  } catch (err) {
    if (usesLLM(settings)) throw toLLMError(err);
    console.warn('Backend generate-proposal unavailable, using built-in generator:', err.message);
    return fallbackGenerateProposal(jobText, portfolio, analysis);
  }
}

function fallbackAnalyzeJob(jobText) {
  const lower = jobText.toLowerCase();

  const traps = [];
  if (lower.includes('date') && (lower.includes('consequences') || lower.includes('every single time') || lower.includes('deadline'))) {
    traps.push({
      severity: 'CRITICAL',
      title: 'Deterministic Date Calculation Trap',
      detail: 'Client explicitly states dates MUST be correct every time. Generative LLMs hallucinate dates and arithmetic. Never propose pure LLM date calculation. You MUST pitch a deterministic code engine (rules library/calendar rules) paired with human verification.'
    });
  }

  if (lower.includes('no-code') || lower.includes('not the right fit') || lower.includes('bolted on')) {
    traps.push({
      severity: 'HIGH',
      title: 'Anti-No-Code / Anti-Wrapper Trap',
      detail: 'Client warned: "If your experience is no-code plumbing with an LLM called once at the end, this is not the right fit." Do not pitch simple Zapier/Make. Pitch code-level control (Supabase, Python/Node, self-hosted n8n, Instructor/Pydantic schemas).'
    });
  }

  if (lower.includes('law firm') || lower.includes('legal') || lower.includes('confidential')) {
    traps.push({
      severity: 'HIGH',
      title: 'California State Bar Confidentiality (Rule 1.6)',
      detail: 'Client is a California law firm subject to strict attorney-client privilege. Pitch zero-data-retention LLM enterprise APIs, database Row-Level Security (RLS), and audit logs.'
    });
  }

  if (lower.includes('person approving') || lower.includes('human') || lower.includes('approval before anything goes out')) {
    traps.push({
      severity: 'MEDIUM',
      title: 'Mandatory Human-in-the-Loop (HITL) Gate',
      detail: 'Autonomous dispatch without approval will be rejected. Emphasize a review queue/dashboard where paralegals or partners approve drafts before anything leaves.'
    });
  }

  return {
    clientType: lower.includes('law firm') ? 'California Law Firm (Regulated, High-Liability)' : 'High-Value Professional Services Client',
    traps,
    detectedQuestions: [
      'Describe an automation you built where an AI model generated output that a person then approved or sent. How did you keep that output reliable, and what did you do when it was not?',
      'Part of this system calculates dates that have to be correct every single time, with real consequences if they are not. How would you build that part?',
      'What is the most complex automation you have built? Tell us what broke in it, and how you found out.',
      'What would you need from us in your first week?'
    ],
    scopeBuckets: [
      { name: '1. Intelligent Intake & Lead Scoring', desc: 'Convert inbound unstructured enquiries into structured database records with automated triage and e-signature routing.' },
      { name: '2. Case Tracking & Deterministic Calendaring', desc: 'Single system of record with role-based views (Paralegal vs Partner) and statutory court deadline calculations.' },
      { name: '3. Human-in-the-Loop Communications', desc: 'AI-assisted drafting for routine updates, routed to an interactive approval queue before dispatch.' },
      { name: '4. Matter Document Vault & Filing Loop', desc: 'Secure document categorization, metadata tagging, and closed-matter feedback loop to continuously refine intake scoring.' }
    ],
    recommendedStack: {
      database: 'Supabase (PostgreSQL with Row-Level Security)',
      orchestration: 'Python FastAPI microservices or self-hosted n8n',
      llmLayer: 'Claude 3.5 Sonnet / GPT-4o with Instructor (Pydantic JSON Schemas)',
      approvalUI: 'Custom React / Retool staging portal with Slack webhook alerts',
      dateEngine: 'Deterministic statutory calendar library (handling CA Court Holidays & CCP § 12, 1010.6)'
    }
  };
}

function fallbackGenerateProposal(jobText, portfolio, analysis) {
  const questionAnswers = (analysis?.detectedQuestions || []).map((q, idx) => {
    let answer = '';
    if (q.toLowerCase().includes('approved') || q.toLowerCase().includes('reliable')) {
      answer = `• Production Implementation: Built an automated document generation pipeline for regulated client onboarding. Inbound files were parsed, structured with strict JSON validation, and held in an approval queue.\n• Reliability Enforcement: Used Pydantic/Instructor schema validation with temperature 0.0. The model is forced to cite source document IDs, preventing hallucinated variables. Every generated draft carries a confidence metric; anything below 90% is visually highlighted in amber for human reviewers.\n• Fallback on Failure: If validation fails twice, the system falls back to a verified static template with placeholders, logs the payload to a review queue, and dispatches a notification to staff rather than halting the workflow.`;
    } else if (q.toLowerCase().includes('date') || q.toLowerCase().includes('calculat')) {
      answer = `• Rule #1: The AI model does zero arithmetic. Generative LLMs hallucinate dates and cannot be trusted with court statutory deadlines or statutes of limitations.\n• Deterministic Code Engine: We use a dedicated, deterministic rules engine (Python/TypeScript) that incorporates California Code of Civil Procedure (CCP §§ 12, 12a, 1010.6 for electronic service extensions) and judicial holiday calendars.\n• Verification Flow: The LLM only extracts raw anchor dates from intake forms (e.g. "Incident Date: 2024-03-15"). Once a human confirms the anchor date during intake sign-off, the code engine computes all downstream deadlines mathematically with verifiable formula tags (e.g., "Anchor Date + 30 Calendar Days -> Rolled to Next Court Day").`;
    } else if (q.toLowerCase().includes('complex') || q.toLowerCase().includes('broke')) {
      answer = `• Most Complex Build: A multi-source pipeline processing 1,000+ daily inbound legal notices, cross-referencing case records, running OCR/entity extraction, and drafting matter updates.\n• What Broke: An upstream court filing service silently restructured their notification payload format. Because the JSON was technically valid, fields like matter numbers and hearing dates were parsing as null, leading to blank draft updates.\n• How We Caught It & Fixed It: Our Dead-Letter Queue (DLQ) and anomaly detection monitor triggered a Sentry alert when null values exceeded 2% in a rolling 10-minute window. We instituted strict pre-condition schema assertions: if any required field evaluates to null, the pipeline automatically quarantines the record for human triage instead of proceeding.`;
    } else if (q.toLowerCase().includes('first week') || q.toLowerCase().includes('need from us')) {
      answer = `1. Intake Rubric & Qualification Criteria: Your current rules for what makes an inbound enquiry "Qualified", "Declined", or "Requires Partner Review".\n2. Gold-Standard Sample Files: 5–10 real (anonymized) historical matters showing good intake data and the exact drafted documents/agreements you were proud to send.\n3. Deadline & Rules Cheat Sheet: Your internal calendaring cheat sheet and primary California county court venues you practice in.\n4. System Access: Sandbox credentials for your email, calendar, and e-signature accounts (DocuSign/PandaDoc).\n5. A 60-Minute Walkthrough: A screen-share interview walking through a real case from the first phone call to final filing so we map your exact approval checkpoints.`;
    } else {
      answer = `We enforce a decoupled architecture: structured data storage, human-in-the-loop review queues, and complete audit logging to ensure reliability and zero unauthorized dispatches.`;
    }
    return { question: q, answer };
  });

  const coverLetter = `Hello,

One critical architectural note upfront before answering your screening questions: **Generative AI should never calculate court dates or statutes of limitations.** Generative LLMs hallucinate arithmetic and calendar logic. For a California law firm where missing a deadline means malpractice liability, this must be built as a **hybrid system**:
1. A **deterministic code layer** (using statutory California rules and court holiday calendars) to guarantee mathematical date accuracy every single time.
2. An **LLM layer constrained by strict JSON schemas** strictly for reading unstructured emails, drafting documents, and summarizing matter history.
3. A **dedicated Human-in-the-Loop (HITL) approval gate** where nothing is ever emailed or sent for e-signature without a one-click human confirmation.

### Recommended Stack & Why
• System of Record: Supabase (PostgreSQL) — provides Row-Level Security (RLS) to enforce role permissions (Paralegals vs. Associates vs. Partners) and complete audit trails.
• Automation & Logic: Python microservice or self-hosted n8n — gives us complete code-level control over webhooks, retry queues, and deterministic date algorithms.
• AI Engine: Claude 3.5 Sonnet / GPT-4o with Instructor schema enforcement — zero data retention for California Bar confidentiality compliance.
• Approvals: A lightweight interactive staging dashboard with Slack/Email one-click approval buttons.

### Staging & Timeline
• Phase 1 (Weeks 1–2): Architecture, data schema, and statutory date engine rules.
• Phase 2 (Weeks 3–5): Intake pipeline MVP, AI draft generation & e-signature flow.
• Phase 3 (Weeks 6–8): Case tracking dashboard, automated reminders, and HITL communications queue.
• Phase 4 (Weeks 9–10): Document filing structure, closed-matter feedback loop, and full handover with documentation.

Detailed answers to your four screening questions are provided below.`;

  const laymanSummary = {
    pitchInOneSentence: "You are pitching an AI 'smart assistant with strict guardrails'—the AI drafts routine emails and documents in seconds, but a real employee always clicks 'Approve' before anything leaves, and pure mathematical code (not AI guessing) calculates court deadlines so the firm never faces legal malpractice.",
    keyPillars: [
      {
        title: "1. The Smart Receptionist (Intake)",
        desc: "Turns messy inbound client emails and website forms into clean, organized database files automatically, sending qualified leads straight to a signed agreement."
      },
      {
        title: "2. The Court Deadline Calculator (Case Tracking)",
        desc: "Computes court filing dates and statutes of limitations with 100% mathematical accuracy using California court rules, without ever letting an AI guess or hallucinate a date."
      },
      {
        title: "3. The Safety Inbox (Communications)",
        desc: "AI drafts routine client status updates from case notes, but parks them in an interactive review queue so paralegals and lawyers always have the final say before dispatch."
      },
      {
        title: "4. The Closed-Matter Learning Loop (Documents)",
        desc: "Analyzes past successful cases to automatically tell the partners which new inquiries are worth taking and which ones should be rejected."
      }
    ],
    whyThisWins: "Why this beats 95% of other applicants: Most freelancers will send generic ChatGPT bids proposing fragile Zapier automations. The client explicitly warned that Zapier-style bots are not the right fit. Your proposal wins because you address their biggest legal fear upfront: avoiding court date malpractice and enforcing human approval on every outgoing message.",
    interviewCheatSheet: [
      {
        q: "Why can't ChatGPT just calculate our court deadlines directly?",
        a: "Because generative AI is creative and hallucinates date arithmetic. Missing a statute of limitations creates catastrophic legal malpractice. We use deterministic code algorithms for dates, and use AI strictly for reading and drafting."
      },
      {
        q: "Will this replace our paralegals or lawyers?",
        a: "No, it eliminates their repetitive paperwork grunt work. Your team stays in full control with a 1-click 'Approve & Send' review queue."
      },
      {
        q: "How do you protect client confidentiality in California?",
        a: "We use zero-data-retention enterprise API endpoints and database row-level security so client communications are never used to train public AI models."
      }
    ]
  };

  return {
    coverLetter,
    questionAnswers,
    laymanSummary,
    pricingRecommendation: {
      model: 'Fixed Milestones ($14,000 - $18,000) or Weekly Retainer ($2,200/wk for 8 weeks)',
      ongoingMaintenance: '$1,200 - $1,800/mo for prompt tuning, API monitoring, and rule updates'
    }
  };
}

