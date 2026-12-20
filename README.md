# RescueFit

Prototype for charity kitchens that get donated food. A volunteer adds a photo
or the donor's message. The app lists the items. Then it marks each line
**Accept**, **Accept part**, or **Redirect**, with the arithmetic shown.

**Live demo:** <https://rescuefit-pei.vercel.app>. No login. It runs in **demo
mode**: AI answers are canned, and your photo or message is not read.

Built as an IMPAC 2026 entry (Holland College, Innovation stream) by a team of
three.

![RescueFit landing page](app/screenshots/home-firstviewport.png)

## What is real

| Part | Status |
|---|---|
| Fit decision (`app/lib/fit.ts`) | Real, unit-tested code. No AI. Runs in the browser |
| Photo and message intake | Claude API route. Needs a key. Live demo is canned. Never accuracy-tested |
| Three-day menu | Claude with a key. Canned without one |
| Kitchens | 6 made-up kitchens in real PEI towns. Capacities are made up |
| Shelf life and impact factors | Sample values with no cited source. Factors file says `PLACEHOLDER` |
| Barcode and spoilage | API routes only. No screen |
| Impact numbers | Python simulation on synthetic data. Not measured |

## How the app works

1. `/api/intake` turns a photo or message into an item list. Shelf-life days
   come from a table, not from the model.
2. `app/lib/fit.ts` takes items soonest-expiry first. Each line must pass three
   limits: free space for its storage type, amount the kitchen can serve before
   expiry, and diet rule.
3. Surplus goes to the nearest other kitchen that can take all of it. If none
   can, it stays unplaced.
4. `/api/plan` returns a three-day menu for the kept food.

Design rule: **the model reads, the code decides.** A person can check each
decision by hand.

### Rejected alternative

Letting the model both read the donation and decide where it goes. The model
only produces the item list. `app/lib/fit.ts` decides accept, accept part, or
redirect.

## Simulation result, with its cost

30 days, 81 synthetic donors, 22 made-up sites, 100 paired runs. Mean food
offered: 6,198 kg.

| Mean kg | Storage only | Kitchen fit | Fit + redirect |
|---|---:|---:|---:|
| Used | 3,481 | 3,476 | 3,830 |
| Expired at kitchens | 812 | 67 | 90 |
| Unallocated | 1,357 | 2,159 | 1,635 |
| Ending stock | 548 | 495 | 642 |

**Fit check alone does not raise food use.** It moves food from "expired" to
"unallocated". The gain comes from redirect.

Fit + redirect against storage only:

- 349 kg more food used (5th to 95th percentile: 231 to 516 kg).
- 722 kg less food expired, and 641 more meal equivalents.
- **Cost:** 279 kg more food unallocated, and about 94 kg more stock at the end.

The gain depends on other kitchens saying yes:

| Scenario | Extra kg used against storage only |
|---|---:|
| No alternate kitchen confirms | -4.9 |
| Reference: 55% confirm | +349.0 |
| All eligible offers confirm | +547.4 |
| High offers | +447.8 |
| Limited prep | +234.7 |

In the stress test where kitchens accept all offers, 2,168 kg expires.

**These numbers do not test `fit.ts`.** The simulation has its own Python rule.
It plans donated food into 30% of daily meals and has no diet check. It can send
part of a lot to one alternate within 35 km. The app can use 100% of daily meals
and checks diet. For a 150-meal kitchen and a one-day item, the app allows about
81 kg and the simulation about 24 kg. Model rules:
[model/ASSUMPTIONS.md](model/ASSUMPTIONS.md).

## Run the app

Needs Node 20.9 or later.

```bash
git clone https://github.com/Yosef-dev116/RescueFit.git
cd RescueFit/app
npm install
npm run dev
```

Open <http://localhost:3000>. With no key, it runs in demo mode. For real model
calls, put `ANTHROPIC_API_KEY` in `app/.env.local`. **Set a spend cap first.**
The app has no login. More: [app/README.md](app/README.md) and
[app/DEPLOY.md](app/DEPLOY.md).

## Run the model and impact lab

Run from the repo root. Python standard library only.

```bash
python3 model/simulate.py     # rewrites model/data/scenario_results.json
python3 model/sensitivity.py  # rewrites docs/sensitivity_results.json
python3 model/build_demo.py   # builds the lab page
```

Open `demo/index.html`, or the
[hosted copy](https://rescuefit-pei.vercel.app/rescuefit/index.html). The app's
impact page reads its own copy of the results, in `app/public/data/`.

The lab shows only Impact lab and Data sources. Intake and decision screens from
an older version are hidden. Tests still run their engine.

## Tests

```bash
python3 -m unittest discover -s model -p 'test_*.py'
node --test model/test_workspace.cjs
cd app && npm run typecheck && npm run lint && npm test && npm run build
```

`.github/workflows/ci.yml` runs these on pull requests and pushes to `main`.

## Limits

- No edit step. Staff cannot correct a wrong item before the fit check.
- Photo reading is not accuracy-tested.
- No real kitchen has piloted or used it.
- Diet match uses keywords. It is not a certification or food-safety advice.
- No accounts. Rate limit counts in memory, separately on each server instance.
- Distances are straight-line. Road distance is longer.
- `npm run validate:data` fails: 3 data files are missing, so the app uses
  samples.

## Repo map

| Folder | Holds |
|---|---|
| `app/` | Next.js web app, live on Vercel |
| `model/` | Python simulation, its data and tests |
| `demo/` | Offline impact lab source |
| `docs/` | Sources, validation notes, adoption notes, extension test plan |
| `archive/impac-2026/` | Competition files. Not updated |

## Team

<!-- TODO(Yosef): add 3 to 5 lines on what you built yourself. -->

Planned roles, from the competition team plan:

- **Yosef** (lead): web app intake, fit check, use-first plan.
- **Rama:** report.
- **Fahd:** simulation, impact dashboard, redirect map.

## Credits

- Barcode API: Open Food Facts, under the Open Database Licence.
- Map tiles: © OpenStreetMap contributors.
- Research sources: [docs/sources.md](docs/sources.md).

## License

MIT. See [LICENSE](LICENSE).
