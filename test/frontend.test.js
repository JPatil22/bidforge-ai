import test from 'node:test';
import assert from 'node:assert/strict';
import { confirmSkill, scoreFit } from '../src/services/fit.js';
import { DEFAULT_PORTFOLIO, SAMPLE_JOBS } from '../src/services/mockData.js';
import { addSkills, EMPTY_PORTFOLIO, hasSampleProof, isEmptyPortfolio, mergeImport, startingPortfolio } from '../src/services/portfolio.js';
import { countPlaceholders, jobTitle, startingJobText, withoutNumber } from '../src/services/proposal.js';
import { readStored } from '../src/services/storage.js';

const skill = (name, importance, status) => ({ skill: name, importance, status, evidence: '' });

test('required skills count double in the fit score', () => {
  assert.equal(scoreFit([]), null);
  assert.equal(scoreFit(undefined), null);
  assert.deepEqual(scoreFit([skill('a', 'required', 'match'), skill('b', 'preferred', 'gap')]), { score: 67, label: 'Possible fit' });
  assert.equal(scoreFit([skill('a', 'required', 'gap'), skill('b', 'preferred', 'match')]).label, 'Weak fit');
});

test('confirming a skill turns only that one into a match', () => {
  const skills = confirmSkill([skill('a', 'required', 'gap'), skill('b', 'required', 'gap')], 'a');
  assert.deepEqual(skills.map(s => s.status), ['match', 'gap']);
});

test('skills are added once, whatever the capitals', () => {
  assert.deepEqual(addSkills(['React'], ['react', ' Vue ', '', 'vue']), ['React', 'Vue']);
});

test('an import never leaves sample proof behind', () => {
  const imported = {
    url: 'https://sam.dev', description: '', detectedTech: [],
    profile: { name: 'Sam', title: 'Dev', bio: 'Hi', techStack: ['Liquid'], failureStory: '', projects: [{ title: 'Shop', client: '', description: '', metrics: '' }] }
  };
  const renamed = { ...DEFAULT_PORTFOLIO, name: 'Sam Lee' };
  for (const start of [DEFAULT_PORTFOLIO, renamed]) {
    assert.equal(hasSampleProof(start), true);
    const { portfolio, addedProjects, removedSample } = mergeImport(start, imported);
    assert.equal(hasSampleProof(portfolio), false);
    assert.deepEqual(portfolio.projects.map(p => p.title), ['Shop']);
    assert.equal(addedProjects, 1);
    assert.equal(removedSample, true);
  }
  const again = mergeImport(mergeImport(EMPTY_PORTFOLIO, imported).portfolio, imported);
  assert.equal(again.addedProjects, 0);
});

test('nobody starts with the made-up sample, and real details are kept', () => {
  assert.equal(isEmptyPortfolio(startingPortfolio(EMPTY_PORTFOLIO)), true);
  assert.equal(isEmptyPortfolio(startingPortfolio(structuredClone(DEFAULT_PORTFOLIO))), true);
  const own = { ...EMPTY_PORTFOLIO, name: 'Sam', techStack: ['Liquid'] };
  assert.equal(startingPortfolio(own), own);
  assert.equal(isEmptyPortfolio(own), false);
  const edited = { ...DEFAULT_PORTFOLIO, name: 'Sam' };
  assert.equal(startingPortfolio(edited), edited);
});

test('placeholders are counted across the letter and answers', () => {
  assert.equal(countPlaceholders(null), 0);
  assert.equal(countPlaceholders({
    coverLetter: 'Hi [ADD A REAL EXAMPLE: a store] there',
    questionAnswers: [{ answer: '[ADD LINK]\n[ADD A REAL EXAMPLE: x]' }, { answer: 'array[0]' }]
  }), 3);
});

test('a question loses its own number, but not a number it starts with', () => {
  for (const q of ['1. Why you?', ' 2) Why you?', 'Q3: Why you?', 'Question 4. Why you?', 'Why you?']) assert.equal(withoutNumber(q), 'Why you?');
  assert.equal(withoutNumber('3 examples of stores?'), '3 examples of stores?');
  assert.equal(withoutNumber('2.5 years enough?'), '2.5 years enough?');
});

test('job title uses the first real line', () => {
  assert.equal(jobTitle('Summary\nFix our Shopify checkout page'), 'Fix our Shopify checkout page');
});

test('the job box starts empty, and only an unused sample is dropped', () => {
  const [{ text: sample }] = SAMPLE_JOBS;
  assert.equal(startingJobText({}), '');
  assert.equal(startingJobText({ jobText: sample, analysis: null, proposal: null }), '');
  assert.equal(startingJobText({ jobText: sample, analysis: { data: {} } }), sample);
  assert.equal(startingJobText({ jobText: 'My own job' }), 'My own job');
});

test('damaged saved data falls back instead of crashing', () => {
  const store = { broken: '{nope', wrong: '{"techStack":1}', number: '5' };
  globalThis.localStorage = { getItem: key => store[key] ?? null };
  for (const key of ['broken', 'number', 'missing']) assert.equal(readStored(key, 'fallback'), 'fallback');
  assert.equal(readStored('wrong', 'fallback', v => Array.isArray(v.techStack)), 'fallback');
});
