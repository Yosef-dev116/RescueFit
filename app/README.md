# RescueFit prototype

An AI copilot for charity kitchens that receive donated food. A volunteer
photographs a delivery. RescueFit names each item, estimates the weight, looks
up shelf life in a table, and decides **Accept**, **Accept part**, or
**Redirect** for every line, with the arithmetic shown. Surplus is routed to
the nearest other kitchen that has room for it. Kitchens here are made up.

Entry for IMPAC 2026 at Holland College, Innovation stream.

## Run it

```bash
cd app
npm install
npm run dev
```

Open <http://localhost:3000>.

The app runs without any API key. Every AI route then answers with canned
data and tags the reply `mode: "demo"`, and the interface shows a red
**DEMO DATA** badge. The fit check, the redirect routing, and the arithmetic
are real in both modes, because none of that is done by the model.

### Turn the model on

Put a key in `app/.env.local`, which `.gitignore` already blocks:

```
ANTHROPIC_API_KEY=sk-ant-...
```

Use a **dedicated key in its own Anthropic Console workspace, with a hard
spend cap**. The deployed app has no accounts and no login, so anyone with
the URL can spend this key. The spend cap is the real control, not the rate
limit, which is best effort only: it lives in memory, so each serverless
instance counts on its own.

Restart the dev server, then prove it works and measure the cost:

```bash
npm run smoke:live
```

It calls every route that reaches the model, which is text intake, photo
intake, the plan route, and the spoilage check. It fails if any of them still
answers in demo mode, and prints the token cost of each call. The app must
already be running, on port 3000 or on the address in `RF_BASE`.

To use a different model, set `RESCUEFIT_MODEL=claude-sonnet-5-5`. The default
is `claude-opus-5-5`.

Deploying it is a separate job. `DEPLOY.md` covers it, including the one
setting that fails for everybody.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm test` | Unit tests (vitest) |
| `npm run typecheck` | `next typegen`, then `tsc --noEmit` |
| `npm run validate:data` | Check `public/data/*.json` against the data contract. Fails today: 3 required files are missing, so the app uses fixtures |
| `npm run smoke:live` | Prove the live model path works, and print its cost |
| `npm run smoke:ui` | Prove the waybill opens in place and intake posts |
| `npm run shots` | Screenshot every route, desktop and mobile |
| `npm run shots:first` | Screenshot the landing page first viewport only |

## How it is put together

```
app/
  app/                  Routes (Next.js App Router)
    page.tsx            Landing. Runs the real fit engine on a sample delivery
    intake/             Photo or donor message in, item list out
    fit/                The fit check, re-decided in the browser
    plan/               Three-day use-first menu
    impact/ network/    Simulation numbers, and the sample kitchen map
    api/intake/         Photo or text to the shared item shape
    api/plan/           The use-first menu
    api/spoilage/       API only, no screen. Fresh, Use today, or Compost
    api/barcode/        API only, no screen. Open Food Facts. Needs no API key
  components/           The document parts: boxes, stamps, gauges, the waybill
  lib/
    schemas.ts          The data contract
    fit.ts              The fit engine. Plain TypeScript, under unit test
    fit.test.ts         Tests for the fit engine
    data.ts             Reads public/data, validates it, falls back to fixtures
    claude.ts           The Anthropic client, demo mode, and cost logging
    guard.ts            Input caps and a best-effort rate limit
    fixtures/           Sample data the live app uses
  public/data/          JSON data. Only scenario_results.json is here now
```

### The one design rule

**The model reads. The code decides.** Claude looks at the photo and nothing
else. Free space per storage type, what the kitchen can plate before the
expiry date, diet rules, and the redirect distance are all plain arithmetic in
`lib/fit.ts`, under unit test. A kitchen manager can check any line by hand.

That is the point. A decision nobody can audit is a decision nobody will
follow, and anyone can read the rule in one file.

### How a donation is decided

Items are handled soonest-expiry first, and they share the kitchen's space.
Each line meets three limits:

1. **Space.** Free kilograms in the storage type the item needs.
2. **Time.** `shelf_life_days x meals_per_day x kg_per_meal`. A kitchen that
   serves 150 meals a day can plate about 81 kg of a one-day item, and no more.
3. **Diet.** A halal or vegetarian kitchen cannot use some items at all,
   whatever space it has.

Whatever does not fit goes to the nearest agency with room for **all** of it,
and that agency's space is then claimed, so a second line cannot be sent to the
same shelf.

## Data

`lib/data.ts` reads the JSON in `public/data/`, validates it against the
contract, and falls back to `lib/fixtures/` with a warning when a file is
missing or malformed. Every API reply reports which it used, for example
`"shelf_life_source": "data"`.

If you see `fixture` when your file is in place, the file failed validation.
Run `npm run validate:data` to see why.

**The fixtures are development data.** The live app uses them for kitchens,
shelf life, and impact factors. Do not present their numbers as measured. The
`sources` block in `lib/fixtures/impact_factors.json` says `PLACEHOLDER` for
that reason.

## Batch runs against the intake route

No accuracy test or accuracy number exists in this repo. If you run one, note
that the intake route returns `mode` on every reply. **Reject any response with
`mode: "demo"`.** A canned answer would make the measured accuracy
meaningless.

For a batch of about 100 images, turn the rate limit off **locally**:

```bash
RESCUEFIT_RATE_LIMIT=0 npm run dev
```

**Never set `RESCUEFIT_RATE_LIMIT` in the Vercel dashboard.** The risk is not
the bypass itself. It is that somebody sets it for the batch, nobody unsets
it, and the limit then stays off with nothing in
the interface to show it. Run the batch against localhost, or against a
separate preview deployment with its own key.

## Credits

- Shelf life: sample values with no cited source, in
  `lib/fixtures/shelf_life.json`.
- Product lookup (barcode API): Open Food Facts, under the Open Database
  Licence.
- Map tiles: OpenStreetMap contributors.
