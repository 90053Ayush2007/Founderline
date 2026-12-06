# Founderline

Founderline is a local-first founder outreach workspace for early-career builders exploring Indian product startups. It helps you make a short list from an inspectable sample, see why a company may fit, write and edit a grounded first note, and keep a manual follow-up log.

## Start the project

Requirements: Node.js 20 or newer. There are no package installs.

```powershell
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). Stop the server with `Ctrl+C`.

To run in watch mode while editing:

```powershell
npm run dev
```

## Complete product flow

1. Replace the clearly labelled sample profile on **Your profile**.
2. Browse and filter the **Founder index**. Open a person to read the evidence and the match explanation.
3. Add someone to **Outreach log**, then make and edit a draft.
4. Save the draft locally. If you want to preview it in an inbox, enter your own address and choose **Open test email**; this opens your email application with a `[TEST]` subject.
5. Update the outreach stage and notes yourself after an action you take outside this prototype.
6. Export a JSON backup from **Your profile** or **Outreach log**.

## Data quality and sending boundary

The included sample has eight Indian-founded or India-built product companies and 16 founders named on company-owned pages or company-published materials. Each founder profile links to public background evidence, and every company has a separate primary source link and review date in [data/startups.json](data/startups.json). The research sample is deliberately small enough to inspect.

No founder email address is included or guessed. An address is not considered valid because it matches a naming pattern. Founderline has no real-recipient sending function, inbox reader, tracking pixel, API key, third-party model call, or background campaign. The test flow is a mail-app hand-off addressed to the test inbox entered by the user.

Profile, drafts, and the outreach log are saved in this browser's local storage. They are not uploaded and do not sync to other devices. Use the JSON export to make your own backup before clearing browser data.

## Project files

- `index.html` — app shell and browser metadata
- `src/app.js` — profile, matching, draft, test, and outreach-log logic
- `src/styles.css` — responsive interface and components
- `data/startups.json` — source-linked sample database; emails remain unknown
- `METHODOLOGY.md` — the separate assignment methodology write-up
- `server.mjs` — dependency-free, loopback-only local development server

## Research note

The product flow is informed by the public [Mapped product page](https://mpped.com/) and [Mapped FAQ](https://mpped.com/faq): profile context, ranked people, transparent personalization, user review, and follow-through. The campaign setup and analytics structure were also reviewed in [Smartlead's campaign setup guide](https://helpcenter.smartlead.ai/en/articles/34-creating-a-cold-email-campaign) and [analytics FAQ](https://www.smartlead.ai/faq/analytics-and-reporting). Founderline uses its own workflow and visual design, adapted to a candidate's one-to-one career outreach. It does not reproduce their sending or tracking features.

## Host or submit

The project is a static browser app; Node is only needed to serve it locally. It can be deployed as a static site with the repository root as the output directory and no build command on a static hosting provider that supports static files. No secrets or environment configuration are required. `server.mjs` is for local use, not the production hosting adapter.

The editable methodology note is [METHODOLOGY.md](METHODOLOGY.md). To meet the assignment's Google Docs requirement, import or paste this note into a separate Google Doc and set link access to **Anyone with the link** before submitting.
