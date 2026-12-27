export const SAMPLE_JOBS = [
  {
    id: 'support-lead',
    title: 'Customer Support Team Lead at an outdoor gear shop',
    text: `Customer Support Team Lead
Larkspur Outdoor (online camping and hiking gear), Denver or remote in the US. Full-time, $58,000 to $66,000 a year.

We sell tents, packs and boots online, and most of our customers write to us the week before a trip. When something is late or missing, they need a person who will sort it out, not a policy. You'll lead a team of six and answer tickets alongside them.

What you'll do:
- Run the daily support queue across email, chat and phone in Zendesk
- Coach six agents, and take over the calls that have gone badly
- Work with the warehouse on late and missing orders
- Tell us every month what customers keep complaining about, and what we should fix

What we're looking for:
- 2+ years leading or training people in a support team
- Zendesk or a similar help desk
- Clear, friendly writing
- Able to work one Saturday a month
- Experience with an online shop is a plus

We are not looking for someone who reads from a script.

To apply, send a resume and a cover letter. In the letter, tell us about a time you turned an unhappy customer around. We don't read applications that leave this out.`
  },
  {
    id: 'law-firm-ca',
    title: 'California Law Firm Operational AI System (Intake, Deadlines & Communications)',
    budget: '$10k - $25k Fixed Price',
    clientCountry: 'United States (California)',
    postedTime: '2 hours ago',
    text: `Summary
Work would be performed for a growing California law firm with almost no operational tooling. Nearly everything runs manually today, and we want one connected system instead, with an AI assistant doing the drafting and summarizing at every stage and a person approving before anything goes out. You would build that system. No legal work, this is the machinery around it.

AI is the centre of this, not a feature bolted on. If your experience is no-code plumbing with an LLM called once at the end, this is not the right fit.

High Level Scope: 

1. Intake. Turning inbound enquiries into structured records, routing them to the right next step, and getting the ones that qualify to a signed agreement - with the conversations captured along the way and the rest closed out cleanly.
2. Case tracking. A single system of record with owners, stages and dates, automated reminders and escalation, recurring reporting, and different views for different roles.
3. Communications. Outbound updates drafted on a schedule from case data and routed for approval. Inbound mail triaged by type, so routine items are handled and substantive ones escalate.
4. Documents. Matter files organized so they can be fed to and from an AI drafting tool, and the output filed back where it belongs.

Over time, outcomes feed back into how new enquiries are scored, so the system gets better at telling us which ones are worth taking. That loop is part of the build.

Several steps involve an AI assistant drafting documents and messages from structured inputs, always with a person approving before anything leaves. Experience wiring an LLM into an automated workflow matters here. We are not training models or building anything custom.

Detailed requirements go to shortlisted candidates after a first call and a signed NDA.

The Approach: 

We are light on tooling today. Most of this is manual, so you would be standing the system up rather than wiring together things we already run. Email, calendar and e-signature is close to the whole of it. We would rather hear what you would build this on than tell you, so propose the stack and say why you would choose it.

Needed From You: 

- Two examples of comparable builds, with links or real detail
- Light scripting for whatever a no-code layer cannot handle
- Written documentation and a handover session. We maintain this after you are gone.
- Experience with legal or other regulated professional-services workflows is a strong plus. If you have built for law firms before, lead with that

Engagement: 

We are open on structure. Tell us how you would stage the work, roughly how long you think it takes, how you would price it, and whether you would want an ongoing arrangement afterwards for upkeep. We are more interested in the reasoning than the number.

Proposals Must Answer the Following: 

They are how we shortlist, so answer them properly rather than sending a generic cover letter.

1. Describe an automation you built where an AI model generated output that a person then approved or sent. How did you keep that output reliable, and what did you do when it was not?
2. Part of this system calculates dates that have to be correct every single time, with real consequences if they are not. How would you build that part?
3. What is the most complex automation you have built? Tell us what broke in it, and how you found out.
4. What would you need from us in your first week?`
  },
  {
    id: 'health-crm',
    title: 'HIPAA-Compliant Patient Intake & Doctor Schedule Copilot',
    budget: '$8k - $15k Fixed Price',
    clientCountry: 'United States (Texas)',
    postedTime: '5 hours ago',
    text: `Looking for a senior full-stack AI engineer to build a HIPAA-compliant intake workflow for a dental network. We need patient voice transcripts and intake forms transformed into HL7/FHIR structured records.

Key Screening Questions:
1. What is your experience with HIPAA compliance and zero-retention LLM models?
2. How do you handle PHI (Personal Health Information) redaction before sending data to external APIs?
3. What is your preferred database stack for audit logging?`
  }
];

export const DEFAULT_PORTFOLIO = {
  name: 'Alex Rivera',
  title: 'Full-Stack AI Automation Engineer & Systems Architect',
  portfolioUrl: 'https://alexrivera.dev',
  bio: 'Specialist in building high-reliability AI operational systems, Human-in-the-Loop workflows, and custom backend infrastructure for regulated professional services.',
  techStack: ['Python', 'TypeScript', 'Node.js', 'Supabase (PostgreSQL)', 'Claude 3.5 Sonnet', 'OpenAI API', 'n8n', 'FastAPI', 'Docker', 'DocuSign API'],
  projects: [
    {
      title: 'Automated Client Intake & E-Sign Engine',
      client: 'Boutique Financial Consulting Firm',
      description: 'Built a structured intake pipeline parsing inbound financial filings, extracting key liabilities via Instructor JSON schemas, and generating custom engagement agreements with a 1-click partner approval queue.',
      metrics: 'Cut manual onboarding time from 4 days to 45 minutes; 0 data leaks across 2,400+ clients.'
    },
    {
      title: 'Regulated Case Management & Statutory Deadline Engine',
      client: 'Dispute Resolution & Arbitration Practice',
      description: 'Architected a deterministic calendaring engine mapping statutory civil procedure rules to calendar synchronization. Integrated human verification gates before locking arbitration dates.',
      metrics: 'Processed 600+ complex matters with 100% deadline accuracy.'
    }
  ],
  failureStory: 'During a live court filing integration, an upstream vendor silently modified their webhook payload schema, causing matter IDs to return null. Our Dead-Letter Queue (DLQ) and anomaly detection monitor triggered a Sentry alert within 12 minutes when null fields crossed 2%, allowing us to quarantine records before any blank drafts were generated.'
};

