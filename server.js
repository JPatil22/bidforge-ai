import express from 'express';
import cors from 'cors';
import axios from 'axios';
import * as cheerio from 'cheerio';
import dotenv from 'dotenv';
import {
  analyzeJobWithLLM,
  generateProposalWithLLM,
  extractPortfolioWithLLM,
  configuredProviders,
  SUPPORTED_PROVIDERS,
  LLMError
} from './llm.js';

dotenv.config();

const usesLLM = (provider) => SUPPORTED_PROVIDERS.includes(provider);

function sendLLMError(res, error, fallbackMessage) {
  if (error instanceof LLMError) {
    return res.status(error.status).json({ error: error.message });
  }
  return res.status(500).json({ error: fallbackMessage });
}

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Which AI providers have a key on the server, so the UI can pick a sensible default
app.get('/api/providers', (req, res) => {
  res.json({ configured: configuredProviders() });
});

// Helper to scrape any public portfolio, github, or personal website
app.post('/api/scrape-portfolio', async (req, res) => {
  const { url, provider, apiKey } = req.body;
  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }

  try {
    let cleanUrl = url.trim();
    if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
      cleanUrl = 'https://' + cleanUrl;
    }

    const response = await axios.get(cleanUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      },
      timeout: 12000
    });

    const $ = cheerio.load(response.data);

    // Remove noise
    $('script, style, noscript, nav, footer, svg, iframe').remove();

    const title = $('title').text().trim() || $('meta[property="og:title"]').attr('content') || '';
    const description = $('meta[name="description"]').attr('content') || $('meta[property="og:description"]').attr('content') || '';
    
    // Extract key headings
    const headings = [];
    $('h1, h2, h3').each((_, el) => {
      const text = $(el).text().replace(/\s+/g, ' ').trim();
      if (text.length > 3 && text.length < 150) {
        headings.push(text);
      }
    });

    // Extract body text chunks
    const textChunks = [];
    $('p, li, article, section').each((_, el) => {
      const text = $(el).text().replace(/\s+/g, ' ').trim();
      if (text.length > 25 && text.length < 500) {
        textChunks.push(text);
      }
    });

    // Visible text for AI extraction, deduplicated (nested elements repeat their children's text)
    const pageText = [...new Set(textChunks)].join('\n').slice(0, 15000);
    const visibleText = $('body').text().replace(/\s+/g, ' ');

    // Extract potential technologies mentioned
    const commonTechs = [
      'React', 'Node.js', 'Next.js', 'TypeScript', 'Python', 'FastAPI', 'Django',
      'Supabase', 'PostgreSQL', 'MongoDB', 'AWS', 'Docker', 'OpenAI', 'Anthropic',
      'Claude', 'LangChain', 'LlamaIndex', 'Tailwind', 'GraphQL', 'n8n', 'Zapier',
      'Make.com', 'Airtable', 'Flask', 'Kubernetes', 'GCP', 'Azure'
    ];

    // Match against visible text only, so a site built with React doesn't automatically "use React"
    const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const detectedTech = commonTechs.filter(tech =>
      new RegExp(`(^|[^\\w.])${escapeRegex(tech)}(?![\\w])`, 'i').test(visibleText)
    );

    // With an AI provider selected, also pull out bio and case studies
    let profile = null;
    let extractionError = null;
    if (usesLLM(provider)) {
      if (pageText.length < 200) {
        extractionError = 'This page has very little readable text (it may be built with JavaScript), so no case studies could be extracted.';
      } else {
        try {
          profile = await extractPortfolioWithLLM({
            provider, apiKey, url: cleanUrl, pageTitle: title, description, headings: headings.slice(0, 20), pageText
          });
        } catch (error) {
          console.error('Error extracting portfolio:', error.message);
          extractionError = error instanceof LLMError ? error.message : 'AI extraction failed.';
        }
      }
    }

    return res.json({
      success: true,
      url: cleanUrl,
      title,
      description,
      headings: headings.slice(0, 10),
      detectedTech,
      profile,
      extractionError,
      extractedSummary: `${title ? title + ' - ' : ''}${description}\n\nKey Highlights:\n` + textChunks.slice(0, 6).join('\n')
    });
  } catch (error) {
    console.error('Error scraping portfolio:', error.message);
    return res.status(500).json({
      error: `Could not scrape URL: ${error.message}. You can manually paste your portfolio or resume details below.`
    });
  }
});

// Helper for local reasoning engine (used if no API key or as instant smart baseline)
function runLocalAnalysis(jobText, portfolio) {
  // 1. Detect Screening Questions
  const questionRegex = /(?:^|\n)\s*(?:[Qq]uestion\s*\d*[:.]|\d+[\.\)]\s*)([^\n\?]+\?|[^\n]+)/g;
  const questions = [];
  let match;
  while ((match = questionRegex.exec(jobText)) !== null) {
    const q = match[1].trim();
    if (q.length > 15 && !questions.includes(q)) {
      questions.push(q);
    }
  }

  // Fallback question detection if numbered items didn't catch all
  if (questions.length === 0) {
    const sentences = jobText.split(/(?<=[.?!])\s+/);
    for (const s of sentences) {
      if (s.includes('?') && s.length > 20 && s.length < 250) {
        questions.push(s.trim());
      }
    }
  }

  // 2. Detect Disqualification Traps & Red Flags
  const traps = [];
  const lowerJob = jobText.toLowerCase();

  if (lowerJob.includes('date') && (lowerJob.includes('consequences') || lowerJob.includes('correct every single time') || lowerJob.includes('deadline'))) {
    traps.push({
      severity: 'CRITICAL',
      title: 'Deterministic Date Calculation Trap',
      detail: 'Client explicitly emphasized that dates MUST be 100% correct every time. Generative LLMs hallucinate dates and arithmetic. Never propose pure LLM date calculation. You MUST pitch a deterministic code engine (rules library/calendar rules) paired with human verification.'
    });
  }

  if (lowerJob.includes('no-code') || lowerJob.includes('not the right fit') || lowerJob.includes('bolted on')) {
    traps.push({
      severity: 'HIGH',
      title: 'Anti-No-Code / Anti-Wrapper Trap',
      detail: 'Client explicitly warned: "If your experience is no-code plumbing with an LLM called once at the end, this is not the right fit." Do not pitch simple Zapier/Make recipes. Pitch a robust, scalable architecture with code-level control (e.g. Supabase, Python/Node, self-hosted n8n, Instructor/Pydantic schemas).'
    });
  }

  if (lowerJob.includes('law firm') || lowerJob.includes('legal') || lowerJob.includes('confidential') || lowerJob.includes('regulated')) {
    traps.push({
      severity: 'HIGH',
      title: 'Regulated / Bar Confidentiality Trap',
      detail: 'This is a California law firm subject to strict attorney-client confidentiality (State Bar Rule 1.6). Propose zero-data-retention LLM enterprise APIs, secure row-level security (RLS), and audit logs.'
    });
  }

  if (lowerJob.includes('person approving') || lowerJob.includes('human') || lowerJob.includes('approval before anything goes out')) {
    traps.push({
      severity: 'MEDIUM',
      title: 'Mandatory Human-in-the-Loop (HITL) Gate',
      detail: 'Autonomous dispatch without approval will be rejected. Emphasize a review queue/dashboard where paralegals or partners approve drafts before anything leaves.'
    });
  }

  // 3. Synthesize Executive Scope
  const scopeBuckets = [
    { name: '1. Intelligent Intake & Lead Scoring', desc: 'Convert inbound unstructured enquiries into structured database records with automated triage and e-signature routing.' },
    { name: '2. Case Tracking & Deterministic Calendaring', desc: 'Single system of record with role-based views (Paralegal vs Partner) and statutory court deadline calculations.' },
    { name: '3. Human-in-the-Loop Communications', desc: 'AI-assisted drafting for routine updates, routed to an interactive approval queue before dispatch.' },
    { name: '4. Matter Document Vault & Filing Loop', desc: 'Secure document categorization, metadata tagging, and closed-matter feedback loop to continuously refine intake scoring.' }
  ];

  return {
    clientType: lowerJob.includes('law firm') ? 'California Law Firm (Regulated, High-Liability)' : 'High-Value Professional Services Client',
    traps,
    detectedQuestions: questions.length > 0 ? questions : [
      'Describe an automation you built where an AI model generated output that a person then approved or sent. How did you keep that output reliable, and what did you do when it was not?',
      'Part of this system calculates dates that have to be correct every single time, with real consequences if they are not. How would you build that part?',
      'What is the most complex automation you have built? Tell us what broke in it, and how you found out?',
      'What would you need from us in your first week?'
    ],
    scopeBuckets,
    recommendedStack: {
      database: 'Supabase (PostgreSQL with Row-Level Security)',
      orchestration: 'Python FastAPI microservices or self-hosted n8n',
      llmLayer: 'Claude 3.5 Sonnet / GPT-4o with Instructor (Pydantic JSON Schemas)',
      approvalUI: 'Custom React / Retool staging portal with Slack webhook alerts',
      dateEngine: 'Deterministic statutory calendar library (handling CA Court Holidays & CCP § 12, 1010.6)'
    }
  };
}

// Endpoint to analyze job
app.post('/api/analyze-job', async (req, res) => {
  try {
    const { jobText, portfolio, apiKey, provider } = req.body;
    if (!jobText) {
      return res.status(400).json({ error: 'Job description is required' });
    }

    const analysis = usesLLM(provider)
      ? await analyzeJobWithLLM({ provider, apiKey, jobText })
      : runLocalAnalysis(jobText, portfolio);
    return res.json({ success: true, data: analysis });
  } catch (error) {
    console.error('Error analyzing job:', error);
    return sendLLMError(res, error, 'Failed to analyze job post');
  }
});

// Endpoint to generate full proposal and question answers
app.post('/api/generate-proposal', async (req, res) => {
  try {
    const { jobText, portfolio, analysis, apiKey, provider, tone } = req.body;

    if (usesLLM(provider)) {
      if (!jobText) {
        return res.status(400).json({ error: 'Job description is required' });
      }
      const proposal = await generateProposalWithLLM({ provider, apiKey, tone, jobText, portfolio, analysis });
      return res.json({ success: true, proposal });
    }

    const portfolioProjects = portfolio?.projects || [];
    const techStack = portfolio?.techStack || ['Python', 'TypeScript', 'Supabase', 'Node.js', 'Claude API'];
    const pastFailStory = portfolio?.failureStory || 'A webhook payload schema changed upstream on a court docket API, causing empty fields. Our dead-letter queue and PagerDuty alert caught it within 15 minutes before any bad data was dispatched.';

    // Generate tailored answers to the screening questions
    const questionAnswers = (analysis?.detectedQuestions || []).map((q, idx) => {
      let title = `Question ${idx + 1}`;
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
        answer = `Based on our production experience building systems with ${techStack.slice(0, 3).join(', ')}, we implement this using a strict decoupled architecture: structured data storage, human-in-the-loop review queues, and complete audit logging to ensure reliability and zero unauthorized dispatches.`;
      }

      return { question: q, answer };
    });

    // The Cover Letter Hook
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

    return res.json({
      success: true,
      proposal: {
        coverLetter,
        questionAnswers,
        laymanSummary,
        pricingRecommendation: {
          model: 'Fixed Milestones ($14,000 - $18,000) or Weekly Retainer ($2,200/wk for 8 weeks)',
          ongoingMaintenance: '$1,200 - $1,800/mo for prompt tuning, API monitoring, and rule updates'
        }
      }
    });
  } catch (error) {
    console.error('Error generating proposal:', error);
    return sendLLMError(res, error, 'Failed to generate proposal');
  }
});

// On Vercel the app runs as a serverless function (api/index.js), so only listen locally
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`BidForge AI backend server running on port ${PORT}`);
  });
}

export default app;

