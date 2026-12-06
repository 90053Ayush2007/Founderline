# Founderline

Founderline is a local-first, evidence-led workspace for early-career builders who want to start thoughtful career conversations with founders at Indian product startups. It turns a candidate profile into transparent founder matches, editable source-grounded email drafts, a self-test mail hand-off, and a manual outreach log.

## Features

- A candidate profile for education, skills, interests, project work, experience, role goals, and location. Incomplete profiles are supported.
- A curated, source-linked directory of 8 companies and 16 founders. Emails are blank and marked Not sourced. Public LinkedIn links appear only when a direct profile was independently identified.
- Deterministic 0–100 relevance signals based on visible overlap with public startup and founder information. Each score explains its signals and weights; it is not a hiring probability.
- Editable plain-text email drafts that use the selected founder, company, source, and candidate-entered facts. The user reviews all text before any hand-off.
- A test-only mail-client hand-off addressed to the saved test inbox on the user's profile. Founder email addresses are never used.
- A manually maintained outreach log with notes and statuses: Saved, Draft, Ready for review, Test sent, Contacted, Replied, Follow-up required, Closed, Meeting, and Paused.
- Versioned browser storage, migration from the earlier workspace, recovery exports for corrupt or unmatched records, duplicate prevention, and JSON workspace export.
- Responsive layouts for desktop, tablet, and mobile.

## Tech stack

- Node.js 20 or newer, using only Node core modules for local serving.
- Semantic HTML, CSS, and vanilla JavaScript ES modules.
- JSON source data and browser localStorage for a single-user, device-local workspace.
- Node's built-in test runner. There are no npm dependencies, paid APIs, AI model calls, secrets, or database services.

## Prerequisites

Install Node.js 20 or newer and npm. No account, API key, database, or package installation is needed.

## Installation and setup

Clone the repository and enter its directory:

    git clone https://github.com/90053Ayush2007/Founderline.git
    cd Founderline

Start the local server:

    npm start

Open http://127.0.0.1:4173. The server binds to loopback only. Stop it with Ctrl+C.

For auto-restart while editing, run npm run dev.

## Sample workflow

1. Open Your profile and replace the clearly labeled example profile. Enter a test inbox you control if you want to use the test hand-off.
2. Open Find founders. Search or filter the directory, compare relevance signals, and open a founder to inspect the source links and evidence.
3. Add a person to the Outreach log. Choose Draft a note, then review every line and edit the subject and body.
4. Save the draft. To preview it in your own email app, choose Open test email to me and confirm the exact recipient is your own inbox. Founderline prefixes the subject with [TEST] and records only that a hand-off was requested; it cannot confirm opening, sending, or delivery.
5. Update the outreach status and notes yourself after an action outside Founderline. The app never detects a reply or sends follow-ups.
6. Export a JSON workspace backup from Your profile or Outreach log.

## Testing

Run the dependency-free automated suite:

    npm test

The tests cover matching, incomplete profiles, draft grounding, the self-test recipient boundary, dataset validation, JSON export, storage failures, migration, deduplication, and recovery data.

## Data and privacy

Company and founder facts in data/startups.json link to company-owned sources or company-published filings. The sample was reviewed on December 6, 2026. The list is intentionally small enough to inspect and is not a complete startup directory.

Profile, draft, and outreach data stay in this browser's localStorage. They are not uploaded or synced. Export a backup before clearing browser data. The app does not include or infer founder email addresses, send to real founders, read an inbox, add tracking pixels, or call an external service.

## Known limitations

- The curated dataset has 8 companies and 16 founders; source pages and roles can change.
- A public founder profile does not establish current hiring, availability, or willingness to receive outreach.
- No founder email discovery, email verification, real sending, delivery tracking, or reply detection is implemented.
- Matching uses exact word-boundary overlap and cannot understand semantic similarity or evaluate candidate quality.
- localStorage is device-local and is not an encrypted, account-backed database. Users must manage their own backups.
- Opening a test mailto link is a request to the user's email app. The app cannot tell whether it opened or sent.

## Project files

- index.html — browser shell and metadata.
- src/app.js and the src/*.mjs modules — UI, matching, drafts, mail safety, storage, validation, and export.
- src/styles.css — responsive styling and interaction states.
- data/startups.json — curated, source-linked startup and founder records.
- tests/ — automated Node test suite.
- server.mjs — dependency-free local HTTP server.
- METHODOLOGY.md — the assignment methodology and sourcing note.

## Reference products

The product flow was informed by the public [Mapped product page](https://mpped.com/) and [Mapped FAQ](https://mpped.com/faq), plus Smartlead's public [campaign setup guide](https://helpcenter.smartlead.ai/en/articles/34-creating-a-cold-email-campaign) and [analytics FAQ](https://www.smartlead.ai/faq/analytics-and-reporting). Founderline uses its own workflow and visual design for candidate-led, one-to-one career outreach. It does not reproduce their bulk sending or tracking behavior.

## Submission note

The separate [Founderline — Methodology Google Doc](https://docs.google.com/document/d/1kRc4Va7ZTtlKUPpgKyrPAr_SCMOZmAECsS8c63RFWJQ/edit?usp=sharing) is set to **Anyone with the link — Viewer**. The editable source is [METHODOLOGY.md](METHODOLOGY.md).
