/**
 * Check the JSON files in public/data against the data contract.
 *
 * Run it with: npm run validate:data
 *
 * Only scenario_results.json lives here now. It is a copy of model output.
 * The other files are optional. When one is absent, the app uses its fixture.
 * A file that is present but fails here also falls back to its fixture in the
 * running app, so the impact page would show sample numbers. CI runs this.
 */

import fs from "node:fs";
import path from "node:path";
import { z } from "zod";

import {
  AgenciesSchema,
  ForecastSchema,
  ImpactFactorsSchema,
  ScenarioResultsSchema,
  ShelfLifeTableSchema,
} from "../lib/schemas";

const DATA_DIR = path.join(process.cwd(), "public", "data");

const FILES: { name: string; schema: z.ZodType; required: boolean }[] = [
  { name: "agencies.json", schema: AgenciesSchema, required: false },
  { name: "shelf_life.json", schema: ShelfLifeTableSchema, required: false },
  { name: "impact_factors.json", schema: ImpactFactorsSchema, required: false },
  {
    name: "scenario_results.json",
    schema: ScenarioResultsSchema,
    required: true,
  },
  { name: "forecast.json", schema: ForecastSchema, required: false },
];

let failures = 0;
let missing = 0;

for (const file of FILES) {
  const full = path.join(DATA_DIR, file.name);

  if (!fs.existsSync(full)) {
    if (file.required) {
      console.error(`MISSING  ${file.name}`);
      missing += 1;
    } else {
      console.warn(`skipped  ${file.name} (optional, not present)`);
    }
    continue;
  }

  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(full, "utf8")) as unknown;
  } catch (error) {
    console.error(
      `BAD JSON ${file.name}: ${error instanceof Error ? error.message : error}`,
    );
    failures += 1;
    continue;
  }

  const parsed = file.schema.safeParse(raw);
  if (parsed.success) {
    console.log(`ok       ${file.name}`);
    continue;
  }

  failures += 1;
  console.error(`FAILED   ${file.name}`);
  for (const issue of parsed.error.issues.slice(0, 8)) {
    const where = issue.path.length > 0 ? issue.path.join(".") : "root";
    console.error(`           ${where}: ${issue.message}`);
  }
  if (parsed.error.issues.length > 8) {
    console.error(`           and ${parsed.error.issues.length - 8} more`);
  }
}

console.log("");
if (failures === 0 && missing === 0) {
  console.log("All data files match lib/schemas.ts.");
  process.exit(0);
}
console.error(`${failures} file(s) failed, ${missing} required file(s) missing.`);
process.exit(1);
