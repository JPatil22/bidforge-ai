import { DEFAULT_PORTFOLIO } from './mockData.js';

export const EMPTY_PORTFOLIO = { name: '', title: '', portfolioUrl: '', bio: '', techStack: [], projects: [], failureStory: '' };

const SAMPLE_TITLES = new Set(DEFAULT_PORTFOLIO.projects.map(p => p.title));
const isSampleProject = (project) => SAMPLE_TITLES.has(project.title);

export const isValidPortfolio = (p) => Array.isArray(p.techStack) && Array.isArray(p.projects);

// The whole profile is still the made-up sample
export const isSamplePortfolio = (p) =>
  p.name === DEFAULT_PORTFOLIO.name && JSON.stringify(p.projects) === JSON.stringify(DEFAULT_PORTFOLIO.projects);

export const isEmptyPortfolio = (p) =>
  !p.bio?.trim() && !p.failureStory?.trim() && p.techStack.length === 0 && p.projects.length === 0;

// The app used to start with the sample filled in, so an untouched one was never the user's choice
export const startingPortfolio = (saved) => (isSamplePortfolio(saved) ? EMPTY_PORTFOLIO : saved);

// Any made-up sample proof is left, which the AI would present as the user's own
export const hasSampleProof = (p) =>
  p.name === DEFAULT_PORTFOLIO.name || p.projects.some(isSampleProject) || p.failureStory === DEFAULT_PORTFOLIO.failureStory;

export function withoutSampleProof(p) {
  if (isSamplePortfolio(p)) return EMPTY_PORTFOLIO;
  return {
    ...p,
    name: p.name === DEFAULT_PORTFOLIO.name ? '' : p.name,
    projects: p.projects.filter(project => !isSampleProject(project)),
    failureStory: p.failureStory === DEFAULT_PORTFOLIO.failureStory ? '' : p.failureStory
  };
}

export function addSkills(techStack, skills) {
  const known = new Set(techStack.map(s => s.toLowerCase()));
  const added = [];
  for (const skill of skills.map(s => s.trim())) {
    if (!skill || known.has(skill.toLowerCase())) continue;
    known.add(skill.toLowerCase());
    added.push(skill);
  }
  return [...techStack, ...added];
}

// Merge an import into the portfolio: real details the user already entered win, sample ones are dropped
export function mergeImport(portfolio, { url, description, detectedTech, profile }) {
  const base = withoutSampleProof(portfolio);
  const knownTitles = new Set(base.projects.map(p => p.title.toLowerCase()));
  const newProjects = (profile?.projects || []).filter(p => p.title && !knownTitles.has(p.title.toLowerCase()));
  const techStack = addSkills(base.techStack, profile ? profile.techStack : (detectedTech || []));

  return {
    portfolio: {
      ...base,
      portfolioUrl: url || base.portfolioUrl,
      name: base.name || profile?.name || '',
      title: base.title || profile?.title || '',
      bio: base.bio || profile?.bio || description || '',
      techStack,
      projects: [...base.projects, ...newProjects],
      failureStory: base.failureStory || profile?.failureStory || ''
    },
    addedProjects: newProjects.length,
    addedSkills: techStack.length - base.techStack.length,
    removedSample: hasSampleProof(portfolio)
  };
}
