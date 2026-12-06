# Approach

Founderline helps an early-career candidate find a reason to request a short career conversation with a founder, review an editable note, and keep a manual record of what happens. It is intentionally a candidate-side workflow, not a bulk-sales campaign tool.

The delivered product includes a candidate profile, a searchable and filterable directory, founder detail views, visible match explanations, editable email drafts, a test-to-self mail-client hand-off, and a manual outreach log. A clearly labeled fictional sample profile makes the app usable on first launch; the UI distinguishes that placeholder from sourced company data.

I reviewed the public [Mapped product page](https://mpped.com/) and [Mapped FAQ](https://mpped.com/faq) for the profile → ranked people → reviewed draft → follow-through workflow. I also reviewed Smartlead's public [campaign setup guide](https://helpcenter.smartlead.ai/en/articles/34-creating-a-cold-email-campaign) and [analytics FAQ](https://www.smartlead.ai/faq/analytics-and-reporting) as references for organizing outreach actions. Founderline uses its own name, visual design, copy, and one-to-one workflow. It does not copy campaign sending or automated tracking.

# Data sourcing

The sample has 8 Indian-founded or India-built product companies and 16 founders. Company and founder claims link to company-owned pages, investor materials, or company filings. Product focus has a separate source link when it differs from the page supporting the founder record. The sample covers applied AI, commerce, payments, developer tools, aerospace, SaaS, clean mobility, and investing. It is a curated research sample, not a complete map of the Indian startup market.

Records were reviewed on December 6, 2026. Fifteen direct public LinkedIn profile URLs were independently identified for the correct founder; no profile URL is added for Vidit Aatrey because the results reviewed were ambiguous. This is a checked link, not a claim that a profile or affiliation can never change. Founder roles and backgrounds are described as sourced snapshots; a title does not imply hiring or availability.

| Company | Founder records | Company/founder source | Product focus source |
| --- | --- | --- | --- |
| Sarvam AI | Vivek Raghavan, Pratyush Kumar | [Sarvam AI, About us](https://www.sarvam.ai/about-us) | Same source |
| Meesho | Vidit Aatrey, Sanjeev Barnwal | [Meesho Life, Leadership](https://www.meesho.io/life) | Same source |
| Razorpay | Harshil Mathur, Shashank Kumar | [Razorpay, Leadership Team](https://razorpay.com/newsroom/leadership-team/) and [founder story](https://razorpay.com/blog/?p=5194) | [Razorpay homepage](https://razorpay.com/) |
| Postman | Abhinav Asthana, Ankit Sobti, Abhijit Kane | [Postman, About Postman](https://www.postman.com/company/about-postman/) | Same source |
| Skyroot Aerospace | Pawan Kumar Chandana, Naga Bharath Daka | [Skyroot, About Skyroot](https://www.skyroot.in/about-skyroot) | Same source |
| Freshworks | Girish Mathrubootham | [Freshworks, founder letter](https://www.freshworks.com/theworks/company-news/a-message-from-our-founder/) and [8-K retirement filing](https://ir.freshworks.com/static-files/88af4495-6d67-4efb-bf11-4ae23f60f9ad) | [Freshworks homepage](https://www.freshworks.com/) |
| Ather Energy | Tarun Mehta, Swapnil Jain | [Ather Energy, Sustainability Report FY 2023–25](https://media.atherenergy.com/Ather-Sustainability-Report-FY23-FY24-FY25.pdf) | [Ather Energy website](https://www.atherenergy.com/) |
| Zerodha | Nithin Kamath, Nikhil Kamath | [Zerodha, About](https://zerodha.com/about/) | Same source |

No broad scraping was used. Unknown facts and founder email fields remain blank. The product does not invent job listings, email addresses, professional relationships, or profile links.

# Email-finding method

Email finding is a documented future workflow, not an implemented feature. For a permitted, small-sample search, start with a company's own contact page and domain, then use sources the company publishes. Prefer an appropriate application or general business-contact route. Do not infer an address from a naming pattern.

If the source and provider terms permit the intended use, a professional email finder such as Hunter could return a candidate business address. Verify it independently and keep the exact source, tool, result, check date, and confidence. Treat catch-all as unresolved, not verified. Suppress invalid, risky, stale, unknown, and opted-out records. Verification can reduce some delivery mistakes; it cannot guarantee delivery, inbox placement, continued validity, or permission to contact.

The app contains no founder email and no email finder or verification integration. Test email is a different path: the user enters an address on their own profile, the app confirms the exact self-test recipient, and a mailto hand-off uses only that address. The app cannot verify control of the inbox or whether the user's mail client opens, sends, or delivers the test.

# Matching and personalisation

Matching is implemented in src/matching.mjs with configurable weights totaling 100:

- Interests: 25 points
- Skills: 25 points
- Experience and projects: 20 points
- Education: 10 points
- Target role: 10 points
- Location: 10 points

The engine compares candidate-entered terms against company sector, public focus, matching tags, founder role, and sourced public background. It uses normalized word-boundary overlap, not a static base score. Each category shows its direct matched terms, evidence source, and points. One or two matching terms fill that category's configured cap. No overlap produces zero. The score is deterministic and means only an overlap relevance signal; it is not hiring odds or an assessment of candidate quality.

Draft generation is implemented in src/drafts.mjs. It uses the selected founder's sourced name and role, the company's sourced focus signal, and candidate facts only when they are present. Personalization signals are shown beside the editor. The user can rewrite both subject and body. No opening, prior relationship, shared interest, achievement, or conversation is assumed. No paid model or external AI service generates the text.

# Tools and AI used

Codex was used as the coding assistant. Public company pages and professional profile links were checked manually; the link and review date are stored with the data. The product does not call an AI model, scraper, lead database, email-finding service, or email-verification service. The local application has no required API key or paid service.

# Tech stack and architecture

The app uses semantic HTML, CSS, and vanilla browser JavaScript ES modules. A small Node.js core HTTP server serves static files on 127.0.0.1; the source directory has no installed runtime dependencies. The curated startup dataset is JSON.

The browser runs search, matching, and draft generation locally. Profile, drafts, and the manual pipeline are saved in versioned localStorage. src/storage.mjs migrates the prior v1 workspace to v2, uses stable founder IDs, combines duplicate contacts, preserves orphaned data for export, and handles blocked, corrupt, or full browser storage without silently replacing the last saved value. The JSON export includes the source snapshot and available recovery records. npm test uses Node's built-in test runner.

This is a single-user local prototype. No backend, authentication, account sync, paid database, mailbox integration, or sender infrastructure is implemented. If this became a multi-user product, it would need an authenticated service, tenant-scoped storage, retention and deletion controls, source-change history, permissions-aware enrichment, and durable export before adding any send integration.

# Costs

The assignment prototype cost is $0: it has no dependencies to install, model API, database, domain, email finder, or verification service. Local execution needs a Node.js installation and a browser. The app itself does not incur a per-founder data cost because the sample was researched manually and has no sourced founder emails.

For a future estimate, Hunter's [Data Platform pricing explanation](https://help.hunter.io/en/articles/9920427-data-platform-plans-for-api-users) provides an example of 1,000 search credits at $50 and 1,000 verification credits at $11 under a 12-month plan. That is $61 for those two quotas, not a guaranteed all-in cost per 1,000 usable founders. Search results can be missing or unusable, and plan terms, billing cadence, currency, taxes, provider, and re-check frequency change actual costs. A real budget would also include any permitted data source and a mailbox/sending service if later added. None of those costs are incurred by this app.

# Limitations and trade-offs

The directory is limited to 8 companies and 16 founders, and source pages can change. Public information does not show whether a founder is hiring, available, or open to contact. The 15 public LinkedIn links were checked, but they can move or become private; Vidit Aatrey's ambiguous profile result remains unlinked. No founder email is verified or included.

The lexical matcher does not understand context, synonyms, work quality, or whether a person is truly a good fit. It can produce a zero score for semantically related terms and a high signal for repeated terms. The fictional starter profile must be replaced for meaningful personal matches. The draft is a starting point and must be reviewed for factual accuracy and the candidate's voice.

The workspace is browser-local, does not sync, and is not an encrypted hosted database. Users should export their own backups. Storage may be unavailable or full; in that case the app leaves edits in memory and surfaces a recovery/export path. The test-email feature creates a mail-client hand-off request only. It cannot confirm an open, send, delivery, reply, or follow-up.

# Beyond the product (brownie points)

The next product question is whether a founder is the right first person for a candidate. A later version could let candidates choose a founder, an engineering leader, an alum, a recruiter, or an official application route, with the reason and source shown for each.

Grow the dataset through company submissions, direct review, or permissioned/licensed sources rather than unbounded scraping. Give every fact a source and last-checked date, and add a correction/removal route. Matching could learn from save/skip feedback while keeping reasons visible and avoiding sensitive traits. A future draft assistant could be optional and fact-bound, but only if a user can inspect the source claims and approve every edit.

If usage grew, separate company/source records, profiles, people, and outreach events; add durable export/deletion, access controls, source-refresh jobs, and consent-aware suppression. Measure useful conversations and respectful outcomes, not opens or bulk-send volume.
