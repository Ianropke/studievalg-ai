import assert from "node:assert/strict";
import catalog from "../../public/data/all_programs_catalog.json";
import snapshot from "../data/kot2026.json";
import { browsePrograms, BROWSE_COVERAGE, selectBrowsePrograms } from "../lib/browseCatalog";
import { admission2026Label, admission2026Threshold, getAdmission2026 } from "../lib/admissions2026";
import { extractProgramCity } from "../lib/textUtils";
import { getEnrichedScores, type RawProgramScores } from "../lib/domainScoring";
import { createProgramSlug, getAllPrograms } from "../lib/slugs";

const counts = { matched: 0, identity_conflict: 0, not_in_source: 0 };
for (const program of catalog) counts[getAdmission2026(program).kind]++;
assert.deepEqual(counts, { matched: 879, identity_conflict: 40, not_in_source: 494 });
assert.equal(snapshot.records.length, 957);
const example = catalog.find((program) => program.kot_nr === "10234")!;
assert.equal(admission2026Threshold(getAdmission2026(example)), 7.2);
assert.equal(admission2026Label(getAdmission2026(example)), "7,2");
const conflict = catalog.find((program) => program.kot_nr === "10334")!;
assert.equal(getAdmission2026(conflict).kind, "identity_conflict");
assert.equal(admission2026Threshold(getAdmission2026(conflict)), null);
const absent = catalog.find((program) => program.kot_nr === "10318")!;
assert.equal(getAdmission2026(absent).kind, "not_in_source");
assert.equal(admission2026Threshold(getAdmission2026(absent)), null);
for (const row of snapshot.records.filter((record) => record.threshold === null)) {
  assert.equal(admission2026Label(getAdmission2026({ kot_nr: row.kot_nr, udbud_titel: row.title })), row.kvote1_raw);
}
console.log("Admissions 2026: matching, omissions, threshold and source statuses verified");

// Public discovery covers all 957 active 2026 records; legacy-only rows remain archived.
assert.deepEqual(BROWSE_COVERAGE, { programmeCount: 957, aiProgrammeCount: 525 });
assert.equal(browsePrograms.every((program) => getAdmission2026(program).kind === "matched"), true);
for (const id of ["81422", "13255", "13250", "10318"]) {
  assert.equal(browsePrograms.some((program) => program.kot_nr === id), false, `Legacy ID ${id} leaked into discovery`);
}
assert.deepEqual(selectBrowsePrograms([example, conflict, absent]), [example]);
assert.equal(catalog.some((program) => program.kot_nr === "13255"), true, "Archive must remain intact");
assert.equal(admission2026Label(getAdmission2026(conflict)), "Adgangstal mangler");
assert.equal(admission2026Label(getAdmission2026(absent)), "Adgangstal mangler");

// Renamed 10334 (Mesoamerikastudier) is active in 2026 without inheriting legacy AI scores; new 2026 offers are present.
const active10334 = browsePrograms.find((program) => program.kot_nr === "10334")!;
assert.match(String(active10334.udbud_titel), /Mesoamerikastudier/);
assert.equal(getEnrichedScores(String(active10334.udbud_titel), active10334.scores as RawProgramScores).ranking_eligible.ai, false);

for (const newId of ["20600", "20115", "41430"]) {
  const newProg = browsePrograms.find((program) => program.kot_nr === newId);
  assert.notEqual(newProg, undefined, `New 2026 programme ${newId} missing from browsePrograms`);
  assert.equal(getAdmission2026(newProg!).kind, "matched");
  assert.equal(getEnrichedScores(String(newProg!.udbud_titel), newProg!.scores as RawProgramScores).ranking_eligible.ai, false);
}

// Slim client browse index matches full 957 KOT 2026 set and zero duplicate slugs on server routes.
assert.equal(browsePrograms.length, snapshot.records.length);
assert.equal(browsePrograms.length, BROWSE_COVERAGE.programmeCount);
const actualAiCount = browsePrograms.filter((program) =>
  getEnrichedScores(program.udbud_titel, program.scores as RawProgramScores).ranking_eligible.ai,
).length;
assert.equal(actualAiCount, BROWSE_COVERAGE.aiProgrammeCount);
const viaPedagog = browsePrograms.find((program) => program.kot_nr === "53260")!;
assert.equal(viaPedagog.by, "Aarhus C");
assert.equal(extractProgramCity("Professionsbachelor, pædagog, Aarhus C, Studiestart: sommer- og vinterstart"), "Aarhus C");
assert.equal(browsePrograms.some((program) => program.by === "pædagog" || program.by === "sygeplejerske"), false);

const allRoutes = getAllPrograms();
const allSlugs = allRoutes.map((p) => createProgramSlug(p));
assert.equal(new Set(allSlugs).size, allSlugs.length, "Duplicate slug detected in getAllPrograms()");
console.log("Public discovery: 957/957 KOT 2026 identities, 525 AI estimates, 0 duplicate slugs & clean cities verified");
