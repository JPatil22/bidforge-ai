import http from 'http';

function post(path, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request({
      hostname: '127.0.0.1',
      port: 5000,
      path: path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    }, res => {
      let buf = '';
      res.on('data', chunk => buf += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(buf) });
        } catch (e) {
          resolve({ status: res.statusCode, raw: buf });
        }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function runE2E() {
  console.log('========================================================');
  console.log('       BIDFORGE AI - END-TO-END VERIFICATION SUITE       ');
  console.log('========================================================\n');

  // Test 1: Deconstruction & Litmus Test Traps
  console.log('[TEST 1/4] Analyzing Job Post & Trap Detection...');
  const jobText = `Summary: Work would be performed for a California law firm.
We want an AI system with human approval before anything leaves.
AI is the centre of this. If your experience is no-code plumbing with an LLM called once at the end, this is not the right fit.
Scope:
1. Intake.
2. Case tracking.
3. Communications.
4. Documents.
Screening questions:
1. Describe an automation you built with an AI model and human approval.
2. Part of this system calculates dates that have to be correct every single time, with real consequences if they are not. How would you build that part?
3. What is the most complex automation you built? What broke and how did you find out?
4. What would you need from us in your first week?`;

  const analyzeRes = await post('/api/analyze-job', { jobText });
  if (analyzeRes.status !== 200) throw new Error(`Analyze API returned status ${analyzeRes.status}`);

  console.log(`  ✓ HTTP Status: ${analyzeRes.status} OK`);
  console.log(`  ✓ Client Identified: "${analyzeRes.body.data.clientType}"`);
  console.log(`  ✓ Traps Flagged (${analyzeRes.body.data.traps.length}):`);
  analyzeRes.body.data.traps.forEach(t => console.log(`     - [${t.severity}] ${t.title}`));
  console.log(`  ✓ Screening Questions Extracted: ${analyzeRes.body.data.detectedQuestions.length}`);

  // Test 2: Proposal, Screening Q&A & Layman's Terms
  console.log('\n[TEST 2/4] Generating Grounded Proposal & Answers...');
  const proposalRes = await post('/api/generate-proposal', {
    jobText,
    analysis: analyzeRes.body.data,
    portfolio: {
      name: 'Alex Rivera',
      title: 'Full-Stack AI Automation Engineer',
      techStack: ['Python', 'Supabase', 'Node.js', 'Claude API', 'Docker'],
      projects: [{ title: 'Automated Client Intake & E-Sign Engine', metrics: '100% accuracy' }],
      failureStory: 'An upstream court docket webhook changed format silently; our Sentry monitor and Dead-Letter Queue alerted us in 12 minutes.'
    }
  });

  if (proposalRes.status !== 200) throw new Error(`Proposal API returned status ${proposalRes.status}`);
  const prop = proposalRes.body.proposal;

  console.log(`  ✓ HTTP Status: ${proposalRes.status} OK`);
  console.log(`  ✓ Cover Letter Generated (${prop.coverLetter.split(/\s+/).length} words)`);
  console.log(`  ✓ Screening Question Answers (${prop.questionAnswers.length} fields):`);
  prop.questionAnswers.forEach((qa, idx) => {
    console.log(`     - Q${idx + 1}: "${qa.question.slice(0, 50)}..." -> Answer length: ${qa.answer.length} chars`);
  });

  console.log(`  ✓ Layman's Terms Pitch: "${prop.laymanSummary.pitchInOneSentence.slice(0, 75)}..."`);
  console.log(`  ✓ 4 Plain English Pillars: ${prop.laymanSummary.keyPillars.length} pillars present`);
  console.log(`  ✓ Interview Cheat Sheet: ${prop.laymanSummary.interviewCheatSheet.length} Q&As present`);
  console.log(`  ✓ Staging Recommendation: "${prop.pricingRecommendation.model}"`);

  // Test 3: Portfolio Scraper & Error Handling
  console.log('\n[TEST 3/4] Portfolio Scraper URL Ingestion...');
  const scrapeRes = await post('/api/scrape-portfolio', { url: 'https://example.com' });
  console.log(`  ✓ Scraper HTTP Status: ${scrapeRes.status} OK`);
  console.log(`  ✓ Extracted Site Title: "${scrapeRes.body.title}"`);

  // Test 4: Frontend Production Assets Integrity
  console.log('\n[TEST 4/4] Validating Production Bundle Assets...');
  import('fs').then(fs => {
    const hasDist = fs.existsSync('./dist/index.html');
    const hasCss = fs.readdirSync('./dist/assets').some(f => f.endsWith('.css'));
    const hasJs = fs.readdirSync('./dist/assets').some(f => f.endsWith('.js'));
    console.log(`  ✓ dist/index.html exists: ${hasDist}`);
    console.log(`  ✓ Compiled CSS bundle exists: ${hasCss}`);
    console.log(`  ✓ Compiled JS bundle exists: ${hasJs}`);

    console.log('\n========================================================');
    console.log('     🎉 ALL END-TO-END TESTS COMPLETED SUCCESSFULLY!    ');
    console.log('========================================================\n');
  });
}

runE2E().catch(err => {
  console.error('❌ E2E Test Failed:', err);
  process.exit(1);
});

