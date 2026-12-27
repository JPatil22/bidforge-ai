# BidForge AI ⚡
### Free AI cover letter generator for job applications and Upwork proposals

Paste a job post and your resume. BidForge works out whether it is a regular job or a freelance project, then writes a letter to suit it from your own experience.

Instead of outputting generic ChatGPT fluff that gets instantly discarded by clients, BidForge:
1. **Scrapes & Syncs Your Real Portfolio:** Pulls your actual tech stack, case studies, and production metrics from your website, GitHub, or portfolio link.
2. **Deconstructs Complex Jobs & Finds Hidden Traps:** Spots client litmus tests (e.g., anti-no-code warnings, legal compliance, and the fatal "LLM date calculation" malpractice trap).
3. **Isolates Screening Questions:** Generates question-by-question answers with verifiable proof points from your real portfolio.
4. **Separated 1-Click Copy UI:** Separate copy buttons for Upwork's Cover Letter and individual Question 1, 2, 3, and 4 fields.

---

## 🚀 Quick Start

### 1. Start the App (Backend + Frontend together)
```bash
cd bidforge-ai
npm run dev
```

* **Frontend:** `http://localhost:5173`
* **Backend API:** `http://localhost:5000`

---

## 🛠️ Key Capabilities

* **Portfolio Proof Vault:**
  * Enter any public portfolio link, or paste your resume or Upwork profile as text, to import your skills, bio, and case studies.
  * Your portfolio starts empty. You can load a made-up sample profile to try the app; imports remove it, and the app warns you while any of it is left.
  * Enter a **Production Incident / Failure Story** to ace tricky questions like: *"What broke and how did you find out?"*

* **Job Deconstructor Studio:**
  * Paste any Upwork job post (includes pre-loaded 1-click test data for the **California Law Firm $25k** posting and a **Health CRM $15k** posting).
  * Automatically highlights **Critical Disqualification Traps** (e.g., why you must pitch a deterministic court date library instead of LLM arithmetic).
  * **Your Skills vs This Job:** compares the skills the job asks for with your portfolio, gives a fit score, and lets you add a skill you have but didn't list.
  * Outlines the **Executive Deliverable Scope** and **Engineered Architecture Blueprint**.

* **Proposal & Screening Q&A Studio:**
  * Grounded cover letter that addresses risks and recommended stack upfront.
  * Dedicated, separate copy buttons for each Upwork screening question box.
  * Character and word counters with real-time editing. Your job, analysis and edits are saved in the browser.
  * Warns about `[ADD A REAL EXAMPLE]` placeholders you still need to fill in.
  * Pricing recommendations and monthly upkeep retainer upsell ideas.

* **Configurable AI Engine:**
  * Pick **Anthropic Claude Opus 5.5** (recommended), **OpenAI GPT-5** or **Google** in Settings to analyze any job post and write a proposal grounded in your portfolio.
  * Paste your API key in Settings, or leave it blank and set `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY` in `.env` (see `.env.example`). To use Google through Vertex AI instead, save a Google Cloud service account file as `secrets/service-account.json`, or set `GOOGLE_SERVICE_ACCOUNT_JSON` to its contents. Models can be overridden with `ANTHROPIC_MODEL` / `OPENAI_MODEL` / `GEMINI_MODEL`.
  * The **Demo Engine** works with no key but returns canned output written for the sample law-firm job.

---

## ✅ Tests

```bash
npm test
```

Runs offline, with AI replies faked. `npm run build` also writes the landing page's HTML into `dist/index.html`, so search engines can read it without running scripts. The site address appears in `index.html`, `public/robots.txt` and `public/sitemap.xml`; change all three if the domain changes. `POST /api` calls are limited to 40 per 10 minutes per visitor; change it with `RATE_LIMIT`.
