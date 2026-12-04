# public/data

The app reads files here on the server. It checks them against the data
contract in `lib/schemas.ts`.

Now only `scenario_results.json` is here. It is Python model output. The other
files are missing, so the app uses sample fixtures.

## Files the app looks for

| File | Needed by | Falls back to |
|---|---|---|
| `agencies.json` | fit check, kitchen map | `app/lib/fixtures/agencies.json` |
| `shelf_life.json` | intake, fit check, plan | `app/lib/fixtures/shelf_life.json` |
| `impact_factors.json` | intake categories, impact page | `app/lib/fixtures/impact_factors.json` |
| `scenario_results.json` | impact page | `app/lib/fixtures/scenario_results.json` |

## Check a file before you commit it

```bash
cd app
npm run validate:data
```

It prints one line per file. Absent files are skipped. Today only
`scenario_results.json` gets checked. CI runs this check.

A file that fails the check does not crash the app. The app quietly uses the
fixture instead, and numbers on the impact page can then differ from numbers
on the fit page. So always run the check.

The API responses carry the source, for example `"shelf_life_source": "data"`
or `"fixture"`. If you see `fixture` when your file is in place, the file
failed validation. Run the check to see why.

The fixtures in `app/lib/fixtures/` are development data only. Do not present
their numbers as measured. The `sources` block in the impact factors fixture
says `PLACEHOLDER` for that reason.
