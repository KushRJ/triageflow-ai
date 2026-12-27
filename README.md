# TriageFlow AI — Ticket & Document Triage Engine

A zero-cost, 100% client-side ticket triage app by **Kush Jain** (Data Scientist, production GenAI).
Paste one ticket or a whole CSV batch and get category, priority, sentiment, extracted entities
(with PII masked), queue routing and SLA — instantly, in the browser.

> **Honest labelling:** this is a **rule + statistical classifier** (weighted-keyword scoring with
> log-dampened term frequency, plus deterministic priority/SLA/routing rules). It is **not an LLM**,
> uses **no API keys**, and makes **no network calls**. It demonstrates the triage *system design*
> behind production LLM triage work I have shipped (60% faster turnaround, 400+ man-hours/month saved),
> in a form anyone can run and inspect for free.

- Live demo (once deployed): https://kushrj.github.io
- Source: https://github.com/KushRJ/triageflow-ai

## Problem

Support teams drown in unlabelled tickets. Before an agent can help, someone must read each ticket,
decide what it is about, how urgent it is, which team owns it, and pull out the order ID, amount and
contact details — while not leaking personal data into dashboards and exports. That first-pass triage
is repetitive, inconsistent between humans, and exactly the kind of work automation should absorb,
with humans handling judgement calls and low-confidence cases.

## Features

- **Single ticket or CSV batch** — paste text, paste CSV, or upload a `.csv` file.
  Flexible columns (`id`, `subject`/`title`, `body`/`text`/`description`/`message`), quoted fields,
  escaped quotes and CRLF handled by a hand-written parser.
- **Classification** into 8 categories: Billing, Delivery, Damaged Item, Refund, Account, Technical,
  Complaint, General — each with a confidence score.
- **Priority P1–P4 with SLA** (P1 = 4h, P2 = 8h, P3 = 24h, P4 = 72h) from urgency signals, waiting
  time, amount at stake, sentiment and category; the reasons are recorded per ticket.
- **Sentiment**: positive / neutral / negative from a small transparent lexicon.
- **Entity extraction**: order IDs, amounts (₹/Rs/INR and $/USD), dates — and emails/phones,
  **always masked** (`p***@example.com`, `*** *** 3210`) in the UI and in every export.
- **Queue routing** per category (e.g. Refund → Finance Ops, Delivery → Logistics,
  Complaint → Customer Care — Escalations).
- **Dashboard** with hand-rolled canvas charts (no libraries): category bar chart, priority donut.
- **Bundled labelled sample set**: 24 fictional e-commerce/logistics tickets (3 per category) with
  one-click **Load samples** and an **accuracy report** vs labels (category + priority accuracy,
  confusion summary). Current results on that set: **category 100% (24/24), priority 91.7% (22/24)**.
  The samples are deliberately clear-cut, so treat this as a sanity check, not a production benchmark.
- **Results table** with search + category/priority filters; **export CSV or JSON** (masked).
- **Production touches**: input validation with friendly errors, empty states, responsive layout,
  keyboard-accessible tabs, labels, focus styles, `aria-live` status/error regions, semantic HTML.

## Privacy

Everything runs locally in your browser. Pasted/uploaded tickets are never sent anywhere — there is
no backend, no analytics, no external fonts/CDNs/APIs. PII masking is applied before display and
export, so screenshots and shared exports do not leak raw emails or phone numbers.

## Architecture

```mermaid
flowchart LR
    A[Single ticket / CSV paste / CSV upload / Samples] --> B[CSV parser<br/>quoted fields, flexible columns]
    B --> C[Classifier<br/>weighted keyword scoring]
    C --> D[Sentiment lexicon]
    C --> E[Entity extraction<br/>orders, amounts, dates]
    E --> F[PII masking<br/>emails + phones]
    D --> G[Priority + SLA rules]
    E --> G
    G --> H[Queue routing]
    H --> I[Dashboard charts<br/>hand-rolled canvas]
    H --> J[Results table<br/>search + filters]
    H --> K[Export CSV / JSON<br/>masked]
    H --> L[Accuracy report<br/>vs bundled labels]
```

Pure logic lives in `js/triage-core.js` (no DOM), sample data in `js/sample-data.js`, charts in
`js/charts.js`, and DOM wiring in `js/app.js`. Sample data is embedded as a JS module (not fetched),
so the app works from `file://` as well as from any static host.

## Run locally

No build step, no dependencies. Either open `index.html` directly, or serve it:

```bash
python3 -m http.server 8000
# then visit localhost:8000 in your browser
```

## Tests

Unit tests (Node's built-in runner, no packages to install) cover the classifier against the
labelled samples (asserting ≥75% category and ≥70% priority accuracy), entity extraction, PII
masking, priority/SLA rules, CSV parsing edge cases, and export shape:

```bash
node --test
```

## Deployment (GitHub Pages)

This repo ships `.github/workflows/pages.yml` using `actions/upload-pages-artifact` +
`actions/deploy-pages` (with `pages: write` / `id-token: write` permissions and the
`github-pages` environment), plus `.github/workflows/ci.yml` running `node --test` on push/PR.
To publish: push to GitHub, then in **Settings → Pages** set the source to **GitHub Actions**.
Every push to `main` then deploys the static site automatically.

## Production upgrade path

The demo's scorer is deliberately transparent and replaceable. A production version would:

1. **Swap the classifier** for a fine-tuned small model or a hosted LLM classifier
   (e.g. an LLM with structured JSON output, or Azure AI Language custom text classification),
   keeping the same category/priority/queue contract.
2. **Keep the deterministic layer**: PII masking before any model call or log write, SLA timers,
   queue routing, and audit trails of every automated decision.
3. **Human-in-the-loop**: route low-confidence or high-value tickets to agents for one-click
   confirm/correct, and feed those corrections back as training/eval data.
4. **Evaluate properly**: a held-out labelled set from real (anonymised) tickets, per-category
   precision/recall, and drift monitoring — not just a clear-cut demo set.
5. **Integrate**: ingest from helpdesk webhooks (Zendesk/Freshdesk/email), write back tags,
   priority and assignee, and alert on SLA risk.

## Roadmap

- [ ] Per-category precision/recall in the accuracy panel
- [ ] Editable keyword weights / custom categories in the UI
- [ ] Duplicate-ticket detection within a batch
- [ ] Optional bring-your-own-key LLM mode (still client-side, key never stored)
- [ ] SLA breach simulation over a working-hours calendar

## Licence

MIT © 2026 Kush Jain. See `LICENSE`.
