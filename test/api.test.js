import test, { after, before, mock } from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';
import { JWT } from 'google-auth-library';

process.env.VERCEL = '1'; // import the app without it listening on its own port
process.env.RATE_LIMIT = '40';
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
    ['analyze-job', { jobText: 'x'.repeat(15001) }],
    ['analyze-job', { jobText: 'Build a site', provider: 'typo' }],
    ['analyze-job', { jobText: 'Build a site', portfolio: { bio: 'x'.repeat(40001) } }],
    ['generate-proposal', { provider: 'gemini' }],
    ['scrape-portfolio', { url: 123 }],
    ['scrape-portfolio', { url: 'http://127.0.0.1/' }],
    ['scrape-portfolio', { text: 'x'.repeat(20001) }]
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

test('the proposal request names the skills the freelancer has not shown', async () => {
  const call = geminiReplies({ coverLetter: 'Hi', laymanSummary: {}, pricingRecommendation: {} });
  const skill = (name, status) => ({ skill: name, importance: 'required', status, evidence: '' });
  const promptFor = async (skills) => {
    await post('generate-proposal', { jobText: 'Fix our store', analysis: { ...analysis, skills }, provider: 'gemini' });
    return call.mock.calls.at(-1).arguments[1].contents[0].parts[0].text;
  };
  assert.match(await promptFor([skill('Klaviyo', 'gap'), skill('Liquid', 'match'), skill('SEO', 'gap')]), /has not shown these: Klaviyo, SEO\./);
  assert.doesNotMatch(await promptFor([skill('Liquid', 'match')]), /has not shown these/);
  call.mock.restore();
});

test('the proposal request says when a past project has no known result', async () => {
  const call = geminiReplies({ coverLetter: 'Hi', laymanSummary: {}, pricingRecommendation: {} });
  const projects = [{ title: 'Bakery site', metrics: '' }, { title: 'Tea shop', metrics: 'load time 6s to 2s' }];
  const { status } = await post('generate-proposal', { jobText: 'Fix our store', analysis, portfolio: { projects }, provider: 'gemini' });
  assert.equal(status, 200);
  const prompt = call.mock.calls[0].arguments[1].contents[0].parts[0].text;
  assert.match(prompt, /- Bakery site\. No result is known/);
  assert.match(prompt, /- Tea shop\. Result: load time 6s to 2s/);
  call.mock.restore();
});

test('a job application gets different instructions from an Upwork proposal', async () => {
  const call = geminiReplies({ coverLetter: 'Hi', laymanSummary: {}, pricingRecommendation: {} });
  const requestFor = async (jobKind) => {
    await post('generate-proposal', { jobText: 'Lead our support team', analysis: { ...analysis, jobKind }, provider: 'gemini' });
    const { systemInstruction, contents } = call.mock.calls.at(-1).arguments[1];
    return systemInstruction.parts[0].text + contents[0].parts[0].text;
  };
  const application = await requestFor('employment');
  assert.match(application, /Dear Hiring Manager/);
  assert.doesNotMatch(application, /Upwork/);
  // Analyses saved before there were two kinds have no jobKind, and were all for Upwork
  for (const kind of ['freelance', undefined]) assert.match(await requestFor(kind), /You draft Upwork proposals/);
  // Neither kind may lose the honesty rules
  for (const kind of ['employment', 'freelance']) assert.match(await requestFor(kind), /Never claim one marked "gap"/);
  call.mock.restore();
});

test('unusable AI output is reported as an error', async () => {
  for (const reply of ['not json', { hello: 1 }]) {
    const call = geminiReplies(reply);
    const res = await post('analyze-job', { jobText: 'Fix our store', provider: 'gemini' });
    assert.equal(res.status, 502);
    assert.match(res.body.error, /Google returned/);
    call.mock.restore();
  }
});

test('AI answers are capped in length, and a cut-off answer is reported', async () => {
  const call = mock.method(axios, 'post', async () => ({
    data: { candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: '{"clientType":' }] } }] }
  }));
  const res = await post('analyze-job', { jobText: 'Fix our store', provider: 'gemini' });
  assert.equal(res.status, 502);
  assert.match(res.body.error, /too long to finish/);
  assert.ok(call.mock.calls[0].arguments[1].generationConfig.maxOutputTokens <= 12000);
  assert.equal(call.mock.callCount(), 1);
  call.mock.restore();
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

test('a service account sends Gemini requests to Vertex AI and stays private', async () => {
  const signIn = mock.method(JWT.prototype, 'getAccessToken', async () => ({ token: 'ya29.secret-token' }));
  const call = geminiReplies(analysis);
  const ask = (extra) => post('analyze-job', { jobText: 'Fix our store', provider: 'gemini', ...extra });
  try {
    process.env.GOOGLE_SERVICE_ACCOUNT_JSON = JSON.stringify({
      type: 'service_account', project_id: 'my-project', client_email: 'a@b.test', private_key: 'PRIVATE-KEY'
    });
    assert.equal((await ask()).status, 200);
    const [url, , options] = call.mock.calls[0].arguments;
    assert.match(url, /^https:\/\/aiplatform\.googleapis\.com\/v1\/projects\/my-project\//);
    assert.deepEqual(options.headers, { Authorization: 'Bearer ya29.secret-token' });
    assert.equal(options.maxRedirects, 0);

    // A visitor's own key never touches the service account
    await ask({ apiKey: 'visitor-key' });
    assert.match(call.mock.calls[1].arguments[0], /generativelanguage/);
    assert.deepEqual(call.mock.calls[1].arguments[2].headers, { 'x-goog-api-key': 'visitor-key' });
    assert.equal(signIn.mock.callCount(), 1);

    signIn.mock.mockImplementation(async () => { throw new Error('bad ya29.secret-token -----BEGIN PRIVATE KEY-----abc'); });
    const refused = await ask();
    assert.equal(refused.status, 502);
    process.env.GOOGLE_SERVICE_ACCOUNT_JSON = 'not json PRIVATE-KEY';
    const malformed = await ask();
    assert.equal(malformed.status, 502);
    const seen = [refused.body.error, malformed.body.error, ...console.error.mock.calls.flatMap(c => c.arguments)].join(' ');
    assert.doesNotMatch(seen, /secret-token|BEGIN PRIVATE|PRIVATE-KEY/);
  } finally {
    delete process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
    signIn.mock.restore();
    call.mock.restore();
  }
});

test('the daily limit covers the server credentials but not a visitor key', async () => {
  const call = geminiReplies(analysis);
  process.env.DAILY_AI_LIMIT = '1'; // earlier tests already used more than this
  try {
    const shared = await post('analyze-job', { jobText: 'Fix our store', provider: 'gemini' });
    assert.equal(shared.status, 429);
    assert.match(shared.body.error, /limit for this site/);
    assert.equal(call.mock.callCount(), 0);
    assert.equal((await post('analyze-job', { jobText: 'Fix our store', provider: 'gemini', apiKey: 'visitor-key' })).status, 200);
  } finally {
    delete process.env.DAILY_AI_LIMIT;
    call.mock.restore();
  }
});

// Last, because it uses up the limit
test('too many requests are refused', async () => {
  const statuses = await Promise.all(Array.from({ length: 41 }, () => post('analyze-job', {}).then(r => r.status)));
  assert.ok(statuses.includes(429));
});

test('a Vercel firewall block shows a readable message', async () => {
  const { default: axios } = await import('axios');
  const { analyzeJob } = await import('../src/services/api.js');
  const original = axios.defaults.adapter;
  const reply = (status, error) => {
    axios.defaults.adapter = async (config) => {
      throw new axios.AxiosError('failed', 'ERR_BAD_REQUEST', config, null, { status, data: { error }, headers: {}, config });
    };
  };
  try {
    reply(429, { code: '429', message: 'Too Many Requests', id: 'bom1::x' });
    await assert.rejects(analyzeJob('job', {}), /^Error: Too many requests\. Wait about 10 minutes/);
    reply(429, 'Daily limit reached');
    await assert.rejects(analyzeJob('job', {}), /^Error: Daily limit reached$/);
  } finally {
    axios.defaults.adapter = original;
  }
});
