# Solar Ledger

[![CI](https://github.com/madebymarko/solar-ledger/actions/workflows/ci.yml/badge.svg)](https://github.com/madebymarko/solar-ledger/actions/workflows/ci.yml)

**[Live demo](https://solar-ledger1.vercel.app)** · sign in as `owner@solarledger.test` with `demo1234`

A prototype for billing tenants in a building that shares solar power. It turns sub-meter readings into
invoices under flat, time-of-use or stepped tariffs, and gives the owner, each tenant and the system operator
their own portal.

> [!NOTE]
> This is a prototype. Its data is generated and held in memory, so changes disappear on reload. There is no
> database and no real payment. One tenant can optionally read a real Deye inverter.

![Owner dashboard with consumption and solar generation charts](docs/screenshots/owner.png)

## What it does

- **Owner:** revenue, arrears, tenants, tariffs with retained history, billing runs, printable invoices, USD and ZWG.
- **Tenant:** running charges, usage by hour, day, week or month, solar share, invoices. Tenants see only their own data.
- **Operator:** meter feed status, ingestion log and quarantined readings, with no billing actions.
- **Awkward cases included on purpose:** a meter that stopped reporting, one that was reset, and a suspended tenant.

| Billing | Tariffs |
|---|---|
| ![Invoice list](docs/screenshots/billing.png) | ![Three tariff types](docs/screenshots/tariffs.png) |

## How it works

```mermaid
flowchart LR
  S[Seeded readings<br/>src/data] --> A[aggregation.ts]
  D[Deye Cloud API<br/>optional] --> M[deye/mapper.ts]
  A --> B[billing.ts<br/>flat, time-of-use, stepped]
  A --> P[Owner and operator portals]
  B --> P
  A --> T[Tenant portal]
  B --> T
  M --> T
```

TypeScript · Next.js 15 · React 19 · Tailwind CSS · Recharts · Vitest

```
src/app/         /login, /owner, /tenant, /operator and the auth API
src/components/  portal shell, charts, invoice document
src/data/        generated demo data
src/lib/         billing, aggregation, session, Deye client
tests/           billing and session tests
```

A production version would need PostgreSQL or TimescaleDB, background jobs for ingestion, and real
accounts. The billing and aggregation functions are kept free of I/O so they can move across.

## Run it locally

You need Node.js 24. No configuration is required.

```bash
git clone https://github.com/madebymarko/solar-ledger.git
cd solar-ledger
npm ci
npm run dev      # http://localhost:3000
```

Every demo account uses `demo1234`, and the login page fills them in for you:

| Role | Email |
|---|---|
| Owner | `owner@solarledger.test` |
| Operator | `ops@solarledger.test` |
| Tenant, time-of-use tariff | `chipo@solarledger.test` |
| Tenant, stepped tariff | `farai@solarledger.test` |
| Tenant, meter reset | `rudo@solarledger.test` |
| Tenant, stale feed | `kuda@solarledger.test` |

Set `SESSION_SECRET` on any deployment that matters. It signs the login cookie; without it the app uses a
public demo key.

## Tests

```bash
npm run typecheck
npm test
npm run build
```

Tests check the three tariff calculations, that a reset meter never produces negative usage, and that an edited
login cookie is refused.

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
  and the invoices contain only the fixed monthly charge. Those code paths are synchronous;
  making them live requires converting them to async.
- Deye serves stale previous-day buckets for up to ~2h after local midnight. `dropStaleTail()`
  in `src/lib/deye/mapper.ts` guards against double-counting.

> [!CAUTION]
> The demo logins are public. If you set Deye credentials on a public deployment, anyone can see that
> site's energy use.

## Other limits

- Demo passwords are stored in plain text in `src/data/`. Real accounts need hashing and a user store.
- "Now" is fixed at 16 June 2026 so that the generated data always lines up.

## Contributing and licence

Please open an issue and wait for a reply before starting work: see [CONTRIBUTING.md](CONTRIBUTING.md).
The code is source-available under [PolyForm Noncommercial 1.0.0](LICENSE.md). Commercial use needs my
written agreement.
