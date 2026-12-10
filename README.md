# First Jet Airways – AI-assisted HR Dashboard (MVP prototype)

A clickable prototype that helps a small founding HR team recruit, onboard and plan frontline staff (cabin crew, ground operations, customer service and ramp). It is built for demos to three audiences: **job applicants**, **hiring managers** and an **HR business partner**.

> **Prototype – sample data only.** All 30 candidates and all figures are fictional. AI outputs are simulated with pre-written text. No data leaves the browser.

## Features

| # | Feature | Where |
|---|---------|-------|
| 1 | Applicant pipeline: KPI cards, Kanban (Applied → Onboarding), filters, search, funnel and per-role charts | *Applicant pipeline* |
| 2 | AI-assisted candidate summary: strengths, gaps, interview questions, source evidence, Edit / Approve / Reject AI suggestion, human-only stage decisions | Click any candidate card |
| 3 | Onboarding tracker: training, certifications, background check, start date, progress bar, red/amber/green | *Onboarding & training* |
| 4 | Workforce-risk alerts and an editable management summary | *Workforce risk & reports* |
| 5 | Governance: audit log (filter + CSV export), fairness check, AI-summary accuracy | *Governance & audit* (HR Business Partner only) |
| 6 | Applicant view: status tracker, plain-language stages, AI-use statement, "Request a human reviewer" | Role switcher → *Applicant view* |
| 7 | Feedback widget (1–5 rating + comment, saved in localStorage) | "Give feedback" button |

**Role switcher** (top bar): *Hiring Manager* sees pipeline, onboarding and alerts. *HR Business Partner* also sees governance. *Applicant view* sees only their own application.

**Blind screening** (top bar, on by default) hides names and photos and shows candidate IDs. Names cannot be searched while it is on.

## Files

```
fja-hr-dashboard/
├── index.html   # Page structure, sidebar, top bar, dialogs
├── styles.css   # Aviation navy/sky theme, responsive layout, accessibility styles
├── app.js       # All behaviour; generateSummary() is the LLM integration point
├── data.js      # Fictional sample data (30 candidates, roles, onboarding, audit, fairness)
└── README.md
```

## Run it locally

No build step and no server code are needed.

- **Quickest:** double-click `index.html` to open it in a modern browser (Chrome, Edge, Firefox or Safari).
- **Recommended** (behaves exactly like GitHub Pages): serve the folder locally, then open http://localhost:8000
  ```bash
  cd fja-hr-dashboard
  python3 -m http.server 8000
  # or: npx serve .
  ```

Charts load Chart.js from a CDN, so you need an internet connection to see them. Without one, the charts are replaced by text summaries and everything else still works.

To clear demo decisions, edits and feedback, click **Reset demo data** at the bottom of the sidebar.

## Deploy to GitHub Pages

1. Create a new repository on GitHub, for example `fja-hr-dashboard`. It must be public unless you have a paid plan.
2. Upload the five files to the root of the repository: use **Add file → Upload files**, or run:
   ```bash
   git init && git add . && git commit -m "HR dashboard prototype"
   git branch -M main
   git remote add origin https://github.com/<your-user>/fja-hr-dashboard.git
   git push -u origin main
   ```
3. In the repository, go to **Settings → Pages**.
4. Under **Build and deployment**, set **Source** to *Deploy from a branch*, then choose the branch `main` and the folder `/ (root)`. Click **Save**.
5. Wait one to two minutes. Your site will appear at `https://<your-user>.github.io/fja-hr-dashboard/`.

## Connecting a real LLM later

Look for `generateSummary(candidate)` in `app.js`; it is marked **LLM INTEGRATION POINT**. Replace the simulated body with a call to **your own backend or serverless proxy**, and keep the same return shape. Never put API keys in front-end code: GitHub Pages is public.

## Responsible-AI design choices

- **Human in the loop:** AI drafts content only. Moving a candidate between stages needs a person and a written reason, and both are logged.
- **Transparency:** AI content is labelled, every statement shows its source evidence, and applicants see a plain-language AI statement.
- **No automated ranking or rejection:** cards are sorted by stage only, and the AI gives no scores.
- **Bias safeguards:** blind screening mode, plus a fairness check using the four-fifths rule of thumb.
- **Privacy:** a data-handling note is shown, the audit log uses candidate IDs rather than names, and data is stored only in the browser.
