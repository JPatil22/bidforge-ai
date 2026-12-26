import test, { after, before, mock } from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';

process.env.VERCEL = '1'; // import the app without it listening on its own port
process.env.RATE_LIMIT = '30';
process.env.GEMINI_API_KEY = 'test-key';

const { default: app } = await import('../server.js');
let server;
let base;
const post = async (path, body) => {
  const res = await fetch(`${base}/api/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body)
  });
  return { status: res.status, body: await res.json() };
};
const geminiReplies = (value) => mock.method(axios, 'post', async () => ({
  data: { candidates: [{ content: { parts: [{ text: typeof value === 'string' ? value : JSON.stringify(value) }] } }] }
}));

const analysis = {
  clientType: 'Shopify store',
  traps: [],
  detectedQuestions: ['Which stores have you worked on?'],
  scopeBuckets: [],
  recommendedStack: [{ component: 'Theme', choice: 'Liquid' }],
  skills: [{ skill: 'Shopify Liquid', importance: 'required', status: 'gap', evidence: 'Not shown' }]
};

before(() => new Promise(resolve => {
  mock.method(console, 'error', () => {});
  server = app.listen(0, '127.0.0.1', () => {
    base = `http://127.0.0.1:${server.address().port}`;
    resolve();
  });
}));
after(() => server.close());

test('providers lists the ones with a key and allows no other site', async () => {
  const res = await fetch(`${base}/api/providers`, { headers: { Origin: 'https://evil.example' } });
  assert.ok((await res.json()).configured.includes('gemini'));
  assert.equal(res.headers.get('access-control-allow-origin'), null);
});

test('bad input gets a JSON 400', async () => {
  const cases = [
    ['analyze-job', '{bad'],
    ['analyze-job', {}],
    ['analyze-job', { jobText: '   ' }],
    ['analyze-job', { jobText: { a: 1 } }],
    ['analyze-job', { jobText: 'x'.repeat(30001) }],
    ['analyze-job', { jobText: 'Build a site', provider: 'typo' }],
    ['analyze-job', { jobText: 'Build a site', portfolio: { bio: 'x'.repeat(90000) } }],
    ['generate-proposal', { provider: 'gemini' }],
    ['scrape-portfolio', { url: 123 }],
    ['scrape-portfolio', { url: 'http://127.0.0.1/' }],
    ['scrape-portfolio', { text: 'x'.repeat(40001) }]
  ];
  for (const [path, body] of cases) {
    const res = await post(path, body);
    assert.equal(res.status, 400, `${path} ${JSON.stringify(body).slice(0, 60)}`);
    assert.ok(res.body.error);
  }
  assert.equal((await post('nope', {})).status, 404);
});

test('demo mode answers with the shape the UI needs', async () => {
  const analyzed = await post('analyze-job', { jobText: 'A law firm needs deadline tracking.', provider: 'builtin' });
  assert.equal(analyzed.status, 200);
  assert.ok(Array.isArray(analyzed.body.data.recommendedStack));
  const written = await post('generate-proposal', { jobText: 'A law firm', analysis: analyzed.body.data, provider: 'builtin' });
  assert.equal(written.status, 200);
  assert.ok(written.body.proposal.coverLetter);
  assert.equal(written.body.proposal.questionAnswers.length, analyzed.body.data.detectedQuestions.length);
});

test('analysis sends the portfolio to the AI and returns the skills match', async () => {
  const call = geminiReplies(analysis);
  const res = await post('analyze-job', { jobText: 'Fix our Shopify store', portfolio: { bio: 'UNIQUE-BIO' }, provider: 'gemini' });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.data.skills, analysis.skills);
  assert.match(call.mock.calls[0].arguments[1].contents[0].parts[0].text, /UNIQUE-BIO/);
  call.mock.restore();
});

test('missing proposal fields stay empty instead of being filled with canned text', async () => {
  const call = geminiReplies({
    coverLetter: 'Your checkout is losing sales.',
    questionAnswers: [{ q: 'Which stores?', a: 'Two.' }],
    laymanSummary: {}
  });
  const { status, body } = await post('generate-proposal', { jobText: 'Fix our store', analysis, provider: 'gemini' });
  assert.equal(status, 200);
  assert.deepEqual(body.proposal.questionAnswers, [{ question: 'Which stores?', answer: 'Two.' }]);
  assert.equal(body.proposal.laymanSummary.pitchInOneSentence, '');
  assert.equal(body.proposal.pricingRecommendation.model, '');
  call.mock.restore();
});

test('unusable AI output is reported as an error', async () => {
  for (const reply of ['not json', { hello: 1 }]) {
    const call = geminiReplies(reply);
    const res = await post('analyze-job', { jobText: 'Fix our store', provider: 'gemini' });
    assert.equal(res.status, 502);
    assert.match(res.body.error, /gemini returned/);
    call.mock.restore();
  }
});

test('pasted text imports only what the AI found', async () => {
  const profile = { name: 'Sam', title: '', bio: '', techStack: ['Liquid'], projects: [], failureStory: '' };
  const call = geminiReplies(profile);
  const res = await post('scrape-portfolio', { text: 'I am Sam and I build Shopify themes in Liquid.', provider: 'gemini' });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.profile, profile);
  call.mock.restore();
});

test('errors never reveal the key or the account behind it', async () => {
  const detail = 'Quota exceeded for project 123456789, key test-key, sk-proj-abc***xyz';
  const call = mock.method(axios, 'post', async () => {
    throw Object.assign(new Error('failed'), { response: { status: 429, data: { error: { message: detail } } } });
  });
  const serverKey = await post('analyze-job', { jobText: 'Fix our store', provider: 'gemini' });
  assert.equal(serverKey.status, 429);
  assert.doesNotMatch(serverKey.body.error, /123456789|test-key|sk-proj/);

  const ownKey = await post('analyze-job', { jobText: 'Fix our store', provider: 'gemini', apiKey: 'visitor-key' });
  assert.match(ownKey.body.error, /Quota exceeded/);
  assert.doesNotMatch(ownKey.body.error, /sk-proj/);

  for (const c of call.mock.calls) assert.equal(c.arguments[2].maxRedirects, 0);
  const logged = console.error.mock.calls.flatMap(c => c.arguments).join(' ');
  assert.doesNotMatch(logged, /test-key|sk-proj/);
  call.mock.restore();
});

// Last, because it uses up the limit
test('too many requests are refused', async () => {
  const statuses = await Promise.all(Array.from({ length: 31 }, () => post('analyze-job', {}).then(r => r.status)));
  assert.ok(statuses.includes(429));
});
