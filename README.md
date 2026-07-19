# Solar Ledger — Prototype

A working **web prototype** of the *Solar Monitoring, Sub-Metering & Tenant Billing Platform*
described in the SRS (`SRS_Solar_Metering_Billing_Platform_v2.pdf`). It demonstrates the three
user experiences from the spec — **Owner/Admin**, **Tenant**, and **System Operator** — over a
single multi-unit property ("Borrowdale Mews", Harare) with rich seeded demo data.

> ⚠️ **Prototype, not production.** All data is mock and held in memory. There is no real
> ingestion, no real database, no real payments, and authentication is a simple demo cookie with
> plaintext demo passwords. It exists to illustrate the platform's functionality and UX.

## Tech stack

Chosen for a frictionless GitHub → Vercel deploy:

- **Next.js 15 (App Router) + React 19 + TypeScript** — single deployable, first-class on Vercel.
- **Tailwind CSS** — responsive, low-bandwidth-friendly UI.
- **Recharts** — usage and generation charts.
- **lucide-react** — icons.
- **Data layer:** deterministic TypeScript seed modules in `src/data/` with pure
  aggregation/billing helpers in `src/lib/`. **No external database or env vars** — it clones and
  deploys with zero configuration.

> The SRS's production architecture (Django/DRF + PostgreSQL/TimescaleDB + Celery/Redis) is the
> right target for the real system, but is unsuitable for a Vercel-hosted prototype. The data model,
> aggregation and billing logic here mirror that design so it can be ported later.

## Demo logins

All accounts share the password **`demo1234`**. On the login page, **click any account card to
auto-fill the credentials**, then press *Sign in* (or use the arrow on a card to sign in directly).

| Role | Email |
|------|-------|
| Owner / Admin | `owner@solarledger.test` |
| System Operator | `ops@solarledger.test` |
| Tenant — Unit 1A | `tendai@solarledger.test` |
| Tenant — Unit 1B (ToU tariff) | `chipo@solarledger.test` |
| Tenant — Unit 2A (stepped tariff) | `farai@solarledger.test` |
| Tenant — Unit 2B (meter reset) | `rudo@solarledger.test` |
| Tenant — Unit 3A | `tatenda@solarledger.test` |
| Tenant — Unit 3B (heavy user) | `nyasha@solarledger.test` |
| Tenant — Unit 4A (stale feed) | `kuda@solarledger.test` |
| Tenant — Unit 4B (suspended) | `anesu@solarledger.test` |

## What's demonstrated

**Owner / Admin portal** — property dashboard (revenue, arrears, consumption, generation);
per-tenant detail with usage charts and solar share; tenant CRUD + meter/tariff assignment;
tariff management (flat / time-of-use / stepped) with retained history and multi-currency
(USD ⇄ ZWG toggle); billing console (on-demand run preview, invoice statuses, record payment);
printable PDF invoices; solar & inverter monitoring; data-feed health; notifications; audit log.

**Tenant app** — home with month-to-date running charges, today's usage and live power; usage
history at hourly/daily/weekly/monthly resolution; solar-vs-grid share; invoices & printable PDFs;
payment history; current tariff; notifications. Tenants only ever see their own data.

**System Operator** — feed status, ingestion log (accepted/duplicate/quarantined/backfilled),
quarantine review, stale-feed alerts. No billing actions (read-only role).

The seed data deliberately includes a **stale meter** (Unit 4A), a **meter reset/rollover**
(Unit 2B, handled as an auditable non-negative adjustment), a **suspended tenant** (Unit 4B), and
a mix of invoice statuses (paid / partially paid / overdue / issued) to exercise the edge cases in
the SRS.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
```

```bash
npm run build    # production build
npm start        # serve the production build
```

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel, **New Project → import the repo**. Framework preset auto-detects **Next.js**.
3. No environment variables or database setup required — click **Deploy**.

## Project structure

```
src/
  app/                 routes: /login, /owner/*, /tenant/*, /operator/*, /api/auth/*
  components/          shared UI (PortalShell, charts, InvoiceDocument, StatCard, …)
  data/                seeded mock data (users, tenants, meters, readings generator, invoices, …)
  lib/                 types, session/auth, aggregation, billing, metrics, formatting
  middleware.ts        protects the portal routes
```

## Deye Cloud integration (live tenant)

One tenant — **Simon Chiutsi, Unit 5A, meter `M-1009`** — reads from a real Deye inverter via
the Deye Cloud API instead of the seed generator. Every other tenant is unchanged.

### Setup

1. Register an app at [developer.deyecloud.com](https://developer.deyecloud.com/app) to get an
   **AppId** and **AppSecret**. This is self-serve — no approval step — and works alongside a
   normal Deye Cloud end-user account.
2. `cp .env.example .env.local` and fill it in. `DEYE_REGION` must match the region your account
   was registered in (`eu` / `us` / `india`); accounts are region-bound.
3. Restart the dev server.

Without `.env.local` the app falls back to seed data everywhere and Simon's pages show a
"feed unavailable" notice, so demo and preview deploys keep working with zero configuration.

### How it maps

| Chart | Deye source |
|---|---|
| Solar production | `generationValue` (kWh) / `generationPower` (W) |
| Consumption | `consumptionValue` / `consumptionPower` |
| Grid usage | `purchaseValue` / `purchasePower` — energy **imported** from the grid |
| Battery charge | `batterySOC` (%), averaged per bucket |
| Solar vs grid pie | `consumptionValue − purchaseValue` vs `purchaseValue` |

Hourly buckets come from `/station/history/power` (a rolling 24h at ~5-minute cadence); daily and
weekly from `granularity=2`; monthly from `granularity=3`. Note `gridValue`/`gridPower` is
**export**, not import — the naming is easy to get backwards.

### API quirks verified against a live station

These cost real debugging time and contradict the published docs:

- **`granularity=1` requires `endAt`.** The docs describe it as `startAt`-only; omitting `endAt`
  returns `2101006 invalid param`.
- **`stationId` must be a number.** Passing it as a string also returns `2101006`.
- **The 31-day cap on `granularity=2` is inclusive.** A 31-day span returns
  `2101012 should be within 31 days`; requests are chunked at 30.
- **Month is 1-based** (`month: 7` = July), and unused date components are `0`, not absent.
- **Next.js does not cache POST requests.** Every Deye endpoint is POST, so `next: { revalidate }`
  is silently ignored — the client keeps its own in-process TTL cache instead.

The solar-vs-grid split (`consumptionValue − purchaseValue`) was cross-checked against Deye's own
`purchaseRatio` / `consumptionDischargeRatio` fields and agrees to within 0.01%.

### Known limits

- **Battery SOC history** is only available from the power endpoint, which is capped here at 30
  days. The monthly SOC view therefore covers recent months only.
- **Owner-side pages and billing still read seed data**, so Simon shows 0 kWh in owner roll-ups
  and his invoices contain only the fixed monthly charge. Those code paths are synchronous;
  making them live requires converting them to async.
- Deye serves stale previous-day buckets for up to ~2h after local midnight. `dropStaleTail()`
  in `src/lib/deye/mapper.ts` guards against double-counting.

## Notes & caveats

- Demo state (recording a payment, editing a tariff, adding a tenant) updates the UI but is
  **in-memory only** and resets on reload — there is no persistence layer.
- A fixed reference "now" (16 June 2026) anchors the seeded time-series so charts always line up.
- Reflects the SRS scope boundary: no hardware/ingestion, no fund settlement, no prepaid/STS.
