import express from 'express';
import { rateLimit } from 'express-rate-limit';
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
import { demoAnalysis, demoProposal } from './demoEngine.js';
import { fetchPublicPage, FetchError } from './safeFetch.js';

dotenv.config();

const usesLLM = (provider) => SUPPORTED_PROVIDERS.includes(provider);

const MAX_JOB_CHARS = 30000;
const MAX_PASTED_CHARS = 40000;
const MAX_CONTEXT_CHARS = 80000;

function sendError(res, error, fallbackMessage) {
  if (error instanceof LLMError || error instanceof FetchError) {
    return res.status(error.status).json({ error: error.message });
  }
  return res.status(500).json({ error: fallbackMessage });
}

// Returns an error message if the job request can't be processed, otherwise null
function jobRequestProblem({ jobText, portfolio, analysis, provider }) {
  if (typeof jobText !== 'string' || !jobText.trim()) return 'Job description is required';
  if (jobText.length > MAX_JOB_CHARS) return `That job post is too long (limit ${MAX_JOB_CHARS.toLocaleString('en-US')} characters).`;
  if (JSON.stringify([portfolio, analysis]).length > MAX_CONTEXT_CHARS) return 'Your portfolio is too long. Shorten or remove some case studies.';
  if (provider && provider !== 'builtin' && !usesLLM(provider)) return `Unknown AI provider "${provider}"`;
  return null;
}

const app = express();
const PORT = process.env.PORT || 5000;

// The UI is served from the same origin (Vite proxies /api in development), so there is no CORS:
// other websites can't use this backend, or the server's API key, from their visitors' browsers.
app.disable('x-powered-by');
if (process.env.VERCEL) app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Each POST can cost an AI call. Counts live in memory, so on Vercel the limit is per function instance.
app.use('/api', rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: Number(process.env.RATE_LIMIT) || 40,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: (req) => req.method !== 'POST',
  message: { error: 'Too many requests. Wait a few minutes and try again.' }
}));

// Which AI providers have a key on the server, so the UI can pick a sensible default
app.get('/api/providers', (req, res) => {
  res.json({ configured: configuredProviders() });
});

// Pull the readable text out of a web page
function readPage(html) {
  const $ = cheerio.load(html);

  const title = $('title').first().text().trim() || $('meta[property="og:title"]').attr('content') || '';
  const description = $('meta[name="description"]').attr('content') || $('meta[property="og:description"]').attr('content') || '';

  // Remove noise
  $('script, style, noscript, nav, footer, svg, iframe').remove();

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

  return {
    title,
    description,
    headings: headings.slice(0, 20),
    // Deduplicated, because nested elements repeat their children's text
    pageText: [...new Set(textChunks)].join('\n').slice(0, 15000),
    visibleText: $('body').text().replace(/\s+/g, ' ')
  };
}

// Import a portfolio from a public web page, or from text the user pasted (resume, profile, notes)
app.post('/api/scrape-portfolio', async (req, res) => {
  const { url, text, provider, apiKey } = req.body || {};
  const pasted = typeof text === 'string' ? text.trim() : '';
  if (!pasted && (typeof url !== 'string' || !url.trim())) {
    return res.status(400).json({ error: 'Enter a website address or paste some text' });
  }
  if (pasted.length > MAX_PASTED_CHARS) {
    return res.status(400).json({ error: `That text is too long (limit ${MAX_PASTED_CHARS.toLocaleString('en-US')} characters).` });
  }

  try {
    let cleanUrl = '';
    let page;
    if (pasted) {
      page = { title: '', description: '', headings: [], pageText: pasted, visibleText: pasted };
    } else {
      cleanUrl = url.trim();
      if (!/^[a-z][a-z\d+.-]*:\/\//i.test(cleanUrl)) {
        cleanUrl = 'https://' + cleanUrl;
      }
      const fetched = await fetchPublicPage(cleanUrl);
      cleanUrl = fetched.url;
      page = readPage(fetched.html);
    }
    const { title, description, headings, pageText, visibleText } = page;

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
      if (!pasted && pageText.length < 200) {
        extractionError = 'This page has very little readable text (it may be built with JavaScript). Use "Paste text" instead.';
      } else {
        try {
          profile = await extractPortfolioWithLLM({
            provider, apiKey, url: cleanUrl || 'pasted text', pageTitle: title, description, headings, pageText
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
      extractionError
    });
  } catch (error) {
    console.error('Error importing portfolio:', error.message);
    return sendError(res, error, 'Could not import that portfolio. Paste your details instead.');
  }
});

// Endpoint to analyze job
app.post('/api/analyze-job', async (req, res) => {
  try {
    const { jobText, portfolio, apiKey, provider } = req.body || {};
    const problem = jobRequestProblem(req.body || {});
    if (problem) {
      return res.status(400).json({ error: problem });
    }

    const analysis = usesLLM(provider)
      ? await analyzeJobWithLLM({ provider, apiKey, jobText, portfolio })
      : demoAnalysis(jobText);
    return res.json({ success: true, data: analysis });
  } catch (error) {
    console.error('Error analyzing job:', error.message);
    return sendError(res, error, 'Failed to analyze job post');
  }
});

// Endpoint to generate full proposal and question answers
app.post('/api/generate-proposal', async (req, res) => {
  try {
    const { jobText, portfolio, analysis, apiKey, provider, tone } = req.body || {};
    const problem = jobRequestProblem(req.body || {});
    if (problem) {
      return res.status(400).json({ error: problem });
    }

    if (usesLLM(provider)) {
      const proposal = await generateProposalWithLLM({ provider, apiKey, tone, jobText, portfolio, analysis });
      return res.json({ success: true, proposal });
    }

    return res.json({ success: true, proposal: demoProposal(portfolio, analysis) });
  } catch (error) {
    console.error('Error generating proposal:', error.message);
    return sendError(res, error, 'Failed to generate proposal');
  }
});

// Unknown API routes and unreadable request bodies get JSON, never an HTML page with a stack trace
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found' });
});
app.use((error, req, res, next) => {
  const status = error.status || 500;
  res.status(status).json({ error: status === 413 ? 'That request is too large.' : status < 500 ? 'Invalid request.' : 'Something went wrong.' });
});

// On Vercel the app runs as a serverless function (api/index.js), so only listen locally
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`BidForge AI backend server running on port ${PORT}`);
  });
}

export default app;

