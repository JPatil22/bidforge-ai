import axios from 'axios';

const API_BASE = '/api';

// AI calls can take a few minutes; demo mode answers instantly
const usesLLM = (settings) => settings.provider && settings.provider !== 'builtin';

function toUserError(err) {
  if (err.response?.status === 504) {
    return new Error('AI generation timed out on Vercel. Try again or choose a faster model in Settings.');
  }
  // Vercel's own errors, such as a firewall block, send an object here instead of text
  const sent = err.response?.data?.error;
  const message = (typeof sent === 'string' && sent)
    || (err.response?.status === 429 ? 'Too many requests. Wait about 10 minutes and try again.' : null)
    || (err.response?.status === 404 ? 'Backend route not found. Make sure Vercel serverless functions are deployed.' : null)
    || (err.code === 'ECONNABORTED' ? 'The AI provider took too long to respond. Try again.' : null)
    || (!err.response || err.response.status === 500 ? 'Cannot reach the BidForge backend. Is the server running?' : err.message);
  return new Error(message);
}

async function post(path, body, settings) {
  try {
    const res = await axios.post(`${API_BASE}/${path}`, {
      ...body,
      provider: settings.provider,
      apiKey: settings.apiKey
    }, { timeout: usesLLM(settings) ? 300000 : 25000 });
    return res.data;
  } catch (err) {
    throw toUserError(err);
  }
}

// source is { url } or { text }. Never invent portfolio data on failure: whatever lands in the
// portfolio is treated as true by the AI.
export const importPortfolio = (source, settings = {}) => post('scrape-portfolio', source, settings);

export const analyzeJob = async (jobText, portfolio, settings = {}) =>
  (await post('analyze-job', { jobText, portfolio }, settings)).data;

export const generateFullProposal = async (jobText, portfolio, analysis, settings = {}) =>
  (await post('generate-proposal', { jobText, portfolio, analysis, tone: settings.tone }, settings)).proposal;

// Returns the providers with a key on the server, or [] if the backend is unreachable
export async function getConfiguredProviders() {
  try {
    const res = await axios.get(`${API_BASE}/providers`, { timeout: 15000 });
    return res.data.configured || [];
  } catch {
    return [];
  }
}
