# Sidecar AI — CGO Command Center

A growth and executive-operations platform for Sidecar AI. It turns the CGO workbook into a live app: growth checklists, weekly evidence, AI-proposed updates with human approval, KPIs, benchmarks and a Monday brief — plus executive plans for the CFO, COO, CGO, CMO and CTO, a GovCon section (capture pipeline, contracts, compliance) and an integrations hub.

Live version (private Claude artifact): https://claude.ai/artifact/FBWiDfVKxMUefKPZVGkZPa

## What's inside

| Area | Pages |
| --- | --- |
| Command | Get started walkthrough, Dashboard (customizable), 3D reports, Monday brief |
| Execution | Sales, Marketing, Product direction checklists (list + board) |
| AI workflow | Weekly evidence, AI recommendations (approval queue), Decision log |
| Executive ops | Executive overview, CFO / COO / CGO / CMO / CTO plans, OKRs, Financial plan & budgets, Risk register, Operating cadence |
| GovCon | Capture pipeline (bid/no-bid gate, 3D view), Contracts & backlog, Compliance & registrations |
| Measure | KPI history, Benchmark selector |
| Setup | Company setup, Launch foundation, Integrations, API & data contract, Calendar & reminders, Data & export |
| Help | User guide (every section, with links), Sidecar Copilot (AI chief of staff) |

## Run it locally

It is a static site — no build step.

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080. Outside Claude the app runs in **browser-only mode**: data is saved to `localStorage`, and Copilot falls back to rule-based answers.

## Running inside Claude (full features)

When hosted as a Claude artifact the page uses these declared capabilities:

| Capability | Used for |
| --- | --- |
| `db` | Shared, synced workspace (one document per record, collections listed below) |
| `sample` | Sidecar Copilot (Claude with workspace tools) |
| `user` | Viewer identity |
| `downloads` | Excel, JSON, CSV and .ics exports |
| `mcp` | Pipedrive `getDeals`; Microsoft 365 `outlook_create_draft`; Slack `slack_search_channels`, `slack_send_message_draft` — drafts only, never auto-send |

## Project layout

```
index.html            App shell (side rail, top bar, drawers, script order)
app.css               Brand styling (black glass, chrome, electric blue, orange for urgency; Michroma + Exo 2)
data/seed.json        Starter content extracted from the CGO workbook
img/                  Sidecar AI logo and mark
js/core.js            Constants, helpers, workbook formulas (health, AI priority score, benchmarks…)
js/core2.js           Executive roles, GovCon, compliance, integrations: field explanations, calculations, starter templates
js/store.js           Data layer: Claude db capability with localStorage fallback
js/charts.js          SVG rings, bars, ranges, line charts
js/three-charts.js    Three.js 3D engine and reports
js/views.js           Shell services, dashboard, checklists, item editor
js/views2.js          Evidence, recommendations, decisions, brief, KPIs, benchmarks, calendar, reports, data
js/ops.js             Executive overview, role plans, OKRs, risks, cadence, finance & budgets, company setup
js/govcon.js          Capture pipeline, contracts, compliance
js/integrations.js    Live connectors, CSV/Excel importer with field mapping, systems catalog, API & data contract
js/agent.js           Sidecar Copilot (tool-using agent; proposes, humans approve)
js/guide.js           Get started walkthrough, coach bar, User guide
js/main.js            Routing, navigation, search palette, boot
```

## Data model

Collections: `items`, `roleitems`, `align`, `evidence`, `recs`, `decisions`, `kpis`, `bench`, `nextactions`, `okrs`, `risks`, `cadence`, `budgets`, `opps`, `contracts`, `compliance`, `integrations`, `config` (`main`, `company`, `finance`, `brief`).

The full JSON Schema for every collection is generated in the app at **Setup → API & data contract** (“Download full contract”).

## Integrations

The page does not host a public REST endpoint and stores no API keys. Data moves through:

1. **Claude connectors** (live) — Pipedrive, Microsoft 365, Slack today.
2. **Scheduled Claude tasks** — e.g. weekly SAM.gov pulls written per the data contract.
3. **CSV / Excel import** with presets for Salesforce, HubSpot, Pipedrive, SAM.gov, GovWin/GovTribe, USAspending, QuickBooks/Xero, Asana/Jira.
4. **Zapier / Make / Power Automate** via files or the JSON drop.
5. **Exports** — Excel workbook, JSON backup, CSV, .ics.

## External libraries (loaded from CDN)

- three.js r128 (cdnjs)
- SheetJS 0.18.5 (cdnjs, loaded on demand for Excel import/export)
- Google Fonts: Michroma, Exo 2
