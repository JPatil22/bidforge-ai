const POINTS = { match: 1, partial: 0.5, gap: 0 };

// Scored here rather than by the AI, so the same skills always give the same number.
// Required skills count double. Returns null when there is nothing to score.
export function scoreFit(skills = []) {
  let earned = 0;
  let possible = 0;
  for (const { importance, status } of skills) {
    const weight = importance === 'required' ? 2 : 1;
    earned += weight * (POINTS[status] ?? 0);
    possible += weight;
  }
  if (!possible) return null;

  const score = Math.round((earned / possible) * 100);
  const label = score >= 75 ? 'Strong fit' : score >= 50 ? 'Possible fit' : 'Weak fit';
  return { score, label };
}

// The freelancer says they have a skill the portfolio didn't show
export function confirmSkill(skills, name) {
  return skills.map(s => (s.skill === name ? { ...s, status: 'match', evidence: 'You added this to your skills' } : s));
}
