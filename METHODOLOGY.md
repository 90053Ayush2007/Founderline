# Approach

I understood the brief as a candidate-side workflow: make the candidate's background useful, find people with a real reason to speak, show the reason, make a first note easy to review, and help the candidate remember what they did. I built Founderline around Indian product-company founders because that gives the assignment a specific audience and forces the sample data to do real work.

The product includes an editable background profile for education, skills, interests, experience and projects; a ranked and filterable founder index; person-specific, source-linked public backgrounds; editable personalized drafts; a test-to-self hand-off; and a manually updated outreach log. It starts with a fictional profile clearly labelled as sample data. Every founder and company fact is linked to a primary source, and every sample email address is left blank. There is no real-recipient sending path.

I used the public [Mapped product page](https://mpped.com/) and [Mapped FAQ](https://mpped.com/faq) to understand the profile → ranked people → reviewed draft → follow-through journey. I also looked at [Smartlead's campaign setup](https://helpcenter.smartlead.ai/en/articles/34-creating-a-cold-email-campaign) and [analytics views](https://www.smartlead.ai/faq/analytics-and-reporting) for familiar outreach organization patterns. Founderline has its own name, information architecture, copy and design; it applies these ideas to one-to-one career conversations rather than sales campaigns.

# Data sourcing

The sample has eight Indian-founded or India-built product companies and sixteen founders. I selected them for clear India roots, an official source that explains the founder or product, and a different kind of product/engineering problem: applied AI, commerce, APIs, payments, aerospace, SaaS, clean mobility and investing. This is a purposeful starter set, not a claim to cover the Indian startup market. Freshworks is included as an India-founded company whose official leadership page documents its founder; its Chennai origin is distinct from its present global footprint.

I manually reviewed these company-owned sources on 6 December 2026. Each founder profile also links directly to a company-owned team, leadership or biography source for that person's public background. Where a page publishes only a limited biography, the product shows only that detail; it does not fill gaps with assumptions. I did not scrape a site or directory, and I did not copy professional contact data into the sample.

| Company | Founder names in sample | Company source | Founder background source |
| --- | --- | --- | --- |
| Sarvam AI | Vivek Raghavan, Pratyush Kumar | [Sarvam AI, About us](https://www.sarvam.ai/about-us) | [Sarvam AI, About us](https://www.sarvam.ai/about-us) |
| Meesho | Vidit Aatrey, Sanjeev Barnwal | [Meesho, Software Development Internship brief](https://www.meesho.io/img/careers/Intern-%20Software%20Development.pdf) | [Meesho Life, Leadership](https://www.meesho.io/life) |
| Razorpay | Harshil Mathur, Shashank Kumar | [Razorpay, founder story](https://razorpay.com/blog/?p=5194) | [Razorpay, founder story](https://razorpay.com/blog/?p=5194) |
| Postman | Abhinav Asthana, Ankit Sobti, Abhijit Kane | [Postman, About Postman](https://www.postman.com/company/about-postman/) | [Postman, Press media](https://www.postman.com/company/press-media/) |
| Skyroot Aerospace | Pawan Kumar Chandana, Naga Bharath Daka | [Skyroot, About Skyroot](https://www.skyroot.in/about-skyroot) | [Skyroot, About Skyroot](https://www.skyroot.in/about-skyroot) |
| Freshworks | Girish Mathrubootham | [Freshworks, Leadership](https://www.freshworks.com/company/leadership/) | [Freshworks, Leadership](https://www.freshworks.com/company/leadership/) |
| Ather Energy | Tarun Mehta, Swapnil Jain | [Ather Energy, Governance](https://www.atherenergy.com/investor-relations/governance) | [FY 2023–25 report](https://media.atherenergy.com/Ather-Sustainability-Report-FY23-FY24-FY25.pdf); [Swapnil Jain bio](https://press.atherenergy.com/wp-content/uploads/2023/04/Swapnils_BIO.pdf) |
| Zerodha | Nithin Kamath, Nikhil Kamath | [Zerodha, About](https://zerodha.com/about/) | [Zerodha, About](https://zerodha.com/about/) |

Founder roles and company descriptions are evidence snapshots, not confirmation of current hiring, personal availability or an invitation to contact. The product exposes the source so a user can check context before acting.

# Email-finding method

For a real, small-sample workflow I would start with the company's own contact page and domain, then consult sources the company has chosen to publish, such as an official team page, press page or a role-specific application route. If no appropriate business address is public, I would use the company's stated contact route rather than infer an address from a naming pattern. A pattern is a hypothesis, not evidence.

If the intended contact and use are permitted by the source/provider terms, I would use a professional email finder such as Hunter to find a business address, then independently run an email-verification check. The saved row should include the exact source, tool, status (valid, invalid, catch-all, risky or unknown), check date and source confidence. I would suppress invalid, catch-all, risky, stale and unknown records rather than send to them. Verification reduces some avoidable delivery failures; it cannot guarantee inbox placement, continued validity or permission to contact.

Hunter's current [Data Platform pricing explanation](https://help.hunter.io/en/articles/9920427-data-platform-plans-for-api-users) gives an example of 1,000 search credits for $50 and 1,000 verification credits for $11 under a 12-month plan. That is a $61 budget for those two 1,000-credit quotas, not a guaranteed all-in price for 1,000 usable founders. Actual returned results, plan billing cadence, currency, tax and provider choice change the spend. The assignment sample incurred $0: eight company records were manually reviewed and no email was found or guessed. The app itself does not call Hunter or any email provider.

# Matching and personalisation

Matching is deterministic and visible in `src/app.js`. It compares the candidate's self-entered interests, skills and role keywords against public company focus tags. It starts at 54 points, adds 8 points for each exact or contained term match (at most five), and adds 4 for a matching city. The score is labelled an **interest signal**. It does not mean the company is hiring, the founder is accessible, or the candidate is objectively qualified.

The draft uses only the user's profile, the selected founder's publicly sourced name, and one company fact that links to the source record. The profile's project appears only after the user replaces the sample profile. The template avoids invented shared schools, hobbies, prior conversations, job openings, and praise about personal achievements. It suggests a short conversation and leaves judgment, editing and sending outside the product.

# Tools and AI used

Codex was used as the AI coding assistant. Public company sources were reviewed manually. No model API, paid lead database, scraper, email-enrichment API or external AI service is part of the product. Matching and email templates are readable JavaScript rules; they are free to run and do not need a key. The browser sample has no analytics or tracking service.

# Tech stack and architecture

Founderline uses plain HTML, CSS and modern browser JavaScript, a JSON file for the sourced startup sample, and Node.js core HTTP for local serving. There are no npm dependencies. The browser performs search, scoring and draft generation locally. `localStorage` holds the profile, saved drafts and outreach log; the **Export my data** action downloads a JSON backup. The server binds only to `127.0.0.1` by default.

This is a single-user prototype, not a multi-user production system. A production version would add an authenticated API, tenant-scoped PostgreSQL, encryption for contact data, explicit retention and deletion policies, source-change history, permission-aware email verification jobs, audit logs and a consent-scoped mailbox integration. The UI should still require approval of each first message and provide a safe suppression path.

# Costs

The sample costs $0 to run locally: no dependencies, model calls, email tools, domains or database. A static personal project can be hosted on a free plan; [Vercel lists its Hobby plan at $0 per month](https://vercel.com/pricing) at the time of this review. Its terms and quotas should be checked before using it for anything beyond a personal prototype.

For 1,000 attempted email-finding and verification records, the published Hunter example above suggests $61 for the relevant 1,000 search and 1,000 verification quotas. A real operational budget would also account for the data source, periodic re-verification, a sending domain/mailbox, production storage and taxes. This assignment prototype does not buy or run any of those services and does not send founder emails.

# Limitations and trade-offs

The sample covers only eight companies and may omit strong opportunities. A company page can change after the review date. Its public company facts do not prove that a founder wants outreach or that the company has a suitable opening. No founder email is verified in this version. The matching rules are simple lexical overlap and cannot understand context. The sample profile is fictional. Browser local storage is device-local, not encrypted application storage, account-synced or backed up unless the user exports it. The test function opens an email-client draft; it does not confirm the client sent it or that it arrived. The product cannot see replies and does not send real messages.

These cuts keep the project frugal, inspectable and safe enough to review without pretending that mock infrastructure is production-ready.

# Beyond the product (brownie points)

I would test the target contact first: founders are not always the best first conversation for an early-career candidate, so the candidate should be able to choose founder, engineering lead, recruiter or a warm community connection. Then I would grow the database through permissioned sources, company submissions and licensed data, not broad scraping. Each claim would carry a source, timestamp and confidence, and companies/people would get a correction and removal route.

Matching could become more useful through candidate feedback (save, skip, explain why) and a role-specific, evidence-backed engineering signal. It should avoid sensitive traits and keep every reason inspectable. A local/open-source model could optionally shorten a draft, but only after a fact-checking layer ties every company claim to a source and the sender approves each edit.

At scale I would split the source catalog, founder records, user profiles and outreach events; use queues for source refreshes and verification; enforce rate limits; suppress opt-outs and hard bounces; and minimize how long contact data is retained. I would measure qualified replies and conversations rather than open rates. The direction would be a trusted career-conversation network with fresh evidence and respectful one-to-one outreach, not a bulk email cannon.
