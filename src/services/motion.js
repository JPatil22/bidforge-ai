export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const scrollToElement = (element) =>
  element?.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });

// Delay for the nth item of a list, so items arrive one after another. Capped, so long lists stay quick.
export const stagger = (index, start = 0) => ({ animationDelay: `${start + Math.min(index, 8) * 60}ms` });
