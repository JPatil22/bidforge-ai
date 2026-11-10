import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import axios from 'axios';
import * as z from 'zod/v4';

// Default model per provider. Override with ANTHROPIC_MODEL / OPENAI_MODEL / GEMINI_MODEL.
const DEFAULT_MODELS = {
  anthropic: 'claude-opus-5-5',
  openai: 'gpt-5',
  gemini: 'gemini-3.6-flash'
};

// Read at call time so values from .env (loaded after imports) apply
const modelFor = (provider) => process.env[`${provider.toUpperCase()}_MODEL`] || DEFAULT_MODELS[provider];

const ENV_KEYS = {
  anthropic: 'ANTHROPIC_API_KEY',
  openai: 'OPENAI_API_KEY',
  gemini: 'GEMINI_API_KEY'
};

export const SUPPORTED_PROVIDERS = Object.keys(DEFAULT_MODELS);

// Providers that have a key in the server's environment
export const configuredProviders = () => SUPPORTED_PROVIDERS.filter(p => process.env[ENV_KEYS[p]]);

// Error carrying an HTTP status for the API response
export class LLMError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

// ---------- Output schemas (shared by every provider) ----------

export const AnalysisSchema = z.object({
  clientType: z.string().describe('Short description of who the client is, e.g. "Mid-size dental network (HIPAA-regulated)"'),
  traps: z.array(z.object({
    severity: z.string().describe('One of: CRITICAL, HIGH, MEDIUM'),
    title: z.string(),
    detail: z.string().describe('What the client is really testing for and exactly how the proposal must respond')
  })),
  detectedQuestions: z.array(z.string()).describe('Screening questions copied verbatim from the post, in order'),
  scopeBuckets: z.array(z.object({
    name: z.string().describe('Numbered deliverable name, e.g. "1. Patient Intake Pipeline"'),
    desc: z.string()
  })),
  recommendedStack: z.object({
    database: z.string().describe('System of record'),
    dateEngine: z.string().describe('The component that must be deterministic/exactly correct (dates, billing, compliance rules). If nothing in the job needs this, say what handles correctness-critical logic instead.'),
    orchestration: z.string(),
    llmLayer: z.string().describe('Model choice and how outputs are constrained/validated'),
    approvalUI: z.string().describe('Human review / approval surface')
  })
});

export const ProposalSchema = z.object({
  coverLetter: z.string(),
  questionAnswers: z.preprocess((val) => val == null ? [] : val, z.array(z.preprocess((val) => {
    if (val && typeof val === 'object') {
      return {
        question: val.question || val.q || '',
        answer: val.answer || val.a || ''
      };
    }
    return val;
  }, z.object({
    question: z.string(),
    answer: z.string()
  })))).default([]),
  laymanSummary: z.object({
    pitchInOneSentence: z.string().default('High-reliability AI automation tailored to client workflows with human approval gates.'),
    keyPillars: z.array(z.preprocess((val) => {
      if (val && typeof val === 'object') {
        return {
          title: val.title || val.name || '',
          desc: val.desc || val.description || val.detail || ''
        };
      }
      return val;
    }, z.object({ title: z.string(), desc: z.string() }))).default([]),
    whyThisWins: z.string().default('Addresses disqualification traps and technical risks upfront.'),
    interviewCheatSheet: z.array(z.preprocess((val) => {
      if (val && typeof val === 'object') {
        return {
          q: val.q || val.question || '',
          a: val.a || val.answer || ''
        };
      }
      return val;
    }, z.object({ q: z.string(), a: z.string() }))).default([])
  }),
  pricingRecommendation: z.preprocess((val) => {
    if (!val || typeof val !== 'object') return {};
    return {
      model: val.model || 'Milestone-based or Weekly Retainer',
      ongoingMaintenance: val.ongoingMaintenance || 'Optional monthly upkeep'
    };
  }, z.object({
    model: z.string().describe('Recommended pricing structure with numbers, e.g. fixed milestones or weekly retainer'),
    ongoingMaintenance: z.string().describe('Suggested ongoing upkeep arrangement and price')
  }))
});

// ---------- Prompts ----------

const TONES = {
  authoritative: 'Authoritative systems architect: lead with the biggest technical risk in the job and how you neutralise it.',
  pragmatic: 'Pragmatic consultant: lead with ROI, a fast MVP, and clear milestones.',
  concise: 'Concise specialist: short, bullet-driven technical answers with no filler.'
};

const ANALYSIS_SYSTEM = `You analyse Upwork job posts for a senior freelancer deciding how to bid.

Read the post closely and return:
- clientType: who the client is and what kind of risk they carry.
- traps: the litmus tests and disqualifiers hidden in the post - explicit warnings ("if your experience is X, this is not the right fit"), correctness- or compliance-critical requirements, things a generic bid would get wrong. Only include traps the post actually supports; an empty list is fine.
- detectedQuestions: every screening question the client asks, copied verbatim and in order. If the post asks none, return an empty list.
- scopeBuckets: 3-6 deliverable groups that make up the work.
- recommendedStack: the stack you would propose, with a short reason in each field.

Base everything on this job post. Do not carry over assumptions from other industries.`;

function proposalSystem(tone) {
  return `You write Upwork proposals for a senior freelancer, grounded in their real portfolio.

Voice: ${TONES[tone] || TONES.authoritative}

Rules:
- Only claim experience, projects, clients and metrics that appear in the freelancer's portfolio. Never invent a project, client, number or incident. Where the portfolio has no evidence for something a question asks about, explain how you would approach it and insert a placeholder like [ADD A REAL EXAMPLE: ...] for the freelancer to fill in.
- When a question asks what broke or about a failure, use the freelancer's failure story if one is provided.
- coverLetter: plain text for Upwork's cover letter box (no markdown, no headings with #, no **bold**). Open with the client's biggest risk and how you address it, then the proposed stack and why, then how you would stage the work. Under 350 words. Do not repeat the screening answers.
- questionAnswers: one entry per screening question, in the same order, with the question text copied exactly. Each answer should stand on its own in Upwork's answer box (plain text, short paragraphs or "- " bullets).
- Formatting: these strings are pasted straight into Upwork, so line breaks matter. Separate paragraphs with a blank line (\\n\\n) and put every bullet or numbered item on its own line (\\n before each "- " or "1."). Never run a list together inside one paragraph.
- laymanSummary: for the freelancer, not the client - the pitch in plain English, 3-5 pillars, why this bid beats generic ones, and 3-5 likely interview questions with answers.
- pricingRecommendation: a realistic structure and price range for this scope. If the post states a budget, stay within it; if the scope genuinely needs more, recommend a smaller first phase that fits the budget and price the rest separately. Add an upkeep retainer if the job suggests ongoing work.`;
}

function analysisPrompt(jobText) {
  return `<job_post>\n${jobText}\n</job_post>`;
}

function proposalPrompt(jobText, portfolio, analysis) {
  return `<job_post>
${jobText}
</job_post>

<freelancer_portfolio>
${JSON.stringify(portfolio || {}, null, 2)}
</freelancer_portfolio>

<job_analysis>
${JSON.stringify(analysis || {}, null, 2)}
</job_analysis>

Answer these screening questions, in this order:
${(analysis?.detectedQuestions || []).map((q, i) => `${i + 1}. ${q}`).join('\n') || '(none - return an empty questionAnswers list)'}`;
}

// ---------- Providers ----------

async function callAnthropic({ apiKey, system, prompt, schema, effort }) {
  const client = new Anthropic(apiKey ? { apiKey } : {});

  try {
    const stream = client.beta.messages.stream({
      model: modelFor('anthropic'),
      max_tokens: 32000,
      output_config: { effort, format: zodOutputFormat(schema) },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system,
      messages: [{ role: 'user', content: prompt }]
    });
    const message = await stream.finalMessage();

    if (message.stop_reason === 'refusal') {
      throw new LLMError('Claude declined this request. Try editing the job post or portfolio text.', 422);
    }
    if (message.stop_reason === 'max_tokens') {
      throw new LLMError('Claude ran out of output space before finishing. Try again.', 502);
    }
    return message.content.filter(b => b.type === 'text').map(b => b.text).join('');
  } catch (error) {
    if (error instanceof LLMError) throw error;
    if (error instanceof Anthropic.AuthenticationError) {
      throw new LLMError('Anthropic rejected the API key. Check it in Settings.', 401);
    }
    if (error instanceof Anthropic.RateLimitError) {
      throw new LLMError('Anthropic rate limit hit. Wait a moment and try again.', 429);
    }
    if (error instanceof Anthropic.APIError) {
      throw new LLMError(`Anthropic API error${error.status ? ` ${error.status}` : ''}: ${error.message}`, 502);
    }
    throw error;
  }
}

async function callOpenAI({ apiKey, system, prompt, schema }) {
  const res = await axios.post('https://api.openai.com/v1/chat/completions', {
    model: modelFor('openai'),
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: `${system}\n\nRespond with a single JSON object matching this JSON Schema:\n${JSON.stringify(z.toJSONSchema(schema))}` },
      { role: 'user', content: prompt }
    ]
  }, {
    headers: { Authorization: `Bearer ${apiKey}` },
    timeout: 240000
  });
  return res.data.choices?.[0]?.message?.content || '';
}

async function callGemini({ apiKey, system, prompt, schema }) {
  const res = await axios.post(
    `https://generativelanguage.googleapis.com/v1beta/models/${modelFor('gemini')}:generateContent`,
    {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseJsonSchema: z.toJSONSchema(schema)
      }
    },
    {
      headers: { 'x-goog-api-key': apiKey },
      timeout: 240000
    }
  );
  return res.data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
}

// The Anthropic SDK retries on its own; give the plain HTTP providers the same treatment
// for temporary server errors (e.g. Gemini's 503 "high demand")
function withRetries(caller, attempts = 3) {
  return async (args) => {
    for (let attempt = 1; ; attempt++) {
      try {
        return await caller(args);
      } catch (error) {
        const status = error.response?.status;
        if (attempt >= attempts || !(status >= 500)) throw error;
        await new Promise(resolve => setTimeout(resolve, 2000 * attempt));
      }
    }
  };
}

const CALLERS = { anthropic: callAnthropic, openai: withRetries(callOpenAI), gemini: withRetries(callGemini) };

async function generateStructured({ provider, apiKey, system, prompt, schema, effort }) {
  const caller = CALLERS[provider];
  if (!caller) throw new LLMError(`Unknown provider "${provider}"`, 400);

  const key = apiKey || process.env[ENV_KEYS[provider]];
  // The Anthropic SDK can also pick up credentials from its own config, so only require a key for the others
  if (!key && provider !== 'anthropic') {
    throw new LLMError(`No ${provider} API key. Add one in Settings or set ${ENV_KEYS[provider]} on the server.`, 400);
  }

  let raw;
  try {
    raw = await caller({ apiKey: key, system, prompt, schema, effort });
  } catch (error) {
    if (error instanceof LLMError) throw error;
    if (error.response) {
      const detail = error.response.data?.error?.message || error.message;
      const status = [401, 403].includes(error.response.status) ? 401 : error.response.status === 429 ? 429 : 502;
      throw new LLMError(`${provider} API error ${error.response.status}: ${detail}`, status);
    }
    throw new LLMError(`Could not reach ${provider}: ${error.message}`, 502);
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new LLMError(`${provider} returned output that was not valid JSON. Try again.`, 502);
  }
  const result = schema.safeParse(parsed);
  if (!result.success) {
    throw new LLMError(`${provider} returned JSON in an unexpected shape. Try again.`, 502);
  }
  return result.data;
}

export const PortfolioSchema = z.object({
  name: z.string().describe('Person or agency name, or "" if not stated'),
  title: z.string().describe('Professional title or specialization, or "" if not stated'),
  bio: z.string().describe('2-3 sentence summary of what they do, using only the page content'),
  techStack: z.array(z.string()).describe('Technologies, languages, frameworks and tools the page says they use'),
  projects: z.array(z.object({
    title: z.string(),
    client: z.string().describe('Client name or sector if stated, else ""'),
    description: z.string().describe('What was built and how'),
    metrics: z.string().describe('Outcome or metric exactly as stated on the page, else ""')
  }))
});

const PORTFOLIO_SYSTEM = `You extract a freelancer's portfolio details from the text of their website, GitHub profile or resume page.

Only use what the page says. Never invent a project, client, metric or technology, and never round or embellish numbers. Leave a field as "" when the page does not state it. Include at most 6 projects, preferring ones with concrete detail or results. If the page has no usable portfolio content, return empty strings and empty lists.`;

export function extractPortfolioWithLLM({ provider, apiKey, url, pageTitle, description, headings, pageText }) {
  return generateStructured({
    provider,
    apiKey,
    system: PORTFOLIO_SYSTEM,
    prompt: `<page url="${url}">
Title: ${pageTitle}
Meta description: ${description}
Headings: ${headings.join(' | ')}

${pageText}
</page>`,
    schema: PortfolioSchema,
    effort: 'low'
  });
}

export function analyzeJobWithLLM({ provider, apiKey, jobText }) {
  return generateStructured({
    provider,
    apiKey,
    system: ANALYSIS_SYSTEM,
    prompt: analysisPrompt(jobText),
    schema: AnalysisSchema,
    effort: 'medium'
  });
}

export function generateProposalWithLLM({ provider, apiKey, tone, jobText, portfolio, analysis }) {
  return generateStructured({
    provider,
    apiKey,
    system: proposalSystem(tone),
    prompt: proposalPrompt(jobText, portfolio, analysis),
    schema: ProposalSchema,
    effort: 'high'
  });
}
