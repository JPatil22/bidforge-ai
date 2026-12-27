import { SAMPLE_JOBS } from './mockData.js';

// The job box starts empty. Earlier versions filled it with a sample, which browsers then saved,
// so a saved sample nobody analyzed or wrote a letter for is dropped too.
export function startingJobText({ jobText, analysis, proposal }) {
  if (typeof jobText !== 'string') return '';
  const isUnusedSample = !analysis && !proposal && SAMPLE_JOBS.some(job => job.text === jobText);
  return isUnusedSample ? '' : jobText;
}

// The AI leaves [ADD A REAL EXAMPLE: ...] where the portfolio has no proof. Sending one to a client would be embarrassing.
const PLACEHOLDER = /\[ADD [^\]]*\]/gi;

export function countPlaceholders(proposal) {
  const texts = [proposal?.coverLetter, ...(proposal?.questionAnswers || []).map(qa => qa.answer)];
  return texts.reduce((total, text) => total + ((text || '').match(PLACEHOLDER)?.length || 0), 0);
}

// Short name for a job, to show which job a proposal was written for
export function jobTitle(jobText) {
  const line = jobText.split('\n').map(l => l.trim()).find(l => l.length > 15) || jobText.trim();
  return line.length > 80 ? `${line.slice(0, 80).trimEnd()}…` : line;
}

// Questions often keep the number they had in the job post, which the lists here already show
export const withoutNumber = (question) => question.replace(/^\s*(?:Q(?:uestion)?\s*)?\d{1,2}\s*[.):]\s+/i, '');
