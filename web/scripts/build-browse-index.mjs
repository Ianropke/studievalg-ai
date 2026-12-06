import fs from "node:fs";
import path from "node:path";

const webRoot = path.resolve(import.meta.dirname, "..");
const catalogPath = path.join(webRoot, "public", "data", "all_programs_catalog.json");
const kotPath = path.join(webRoot, "src", "data", "kot2026.json");
const outPath = path.join(webRoot, "src", "data", "browse_programs_index.json");

const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
const kot = JSON.parse(fs.readFileSync(kotPath, "utf8"));

const normalizeTitle = (value) =>
  String(value || "")
    .normalize("NFC")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();

function extractCity(title) {
  const parts = String(title || "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  const withoutStart = parts.filter(
    (part) => !/^studiestart:/i.test(part) && !/^study start:/i.test(part),
  );
  return withoutStart.length >= 2 ? withoutStart[withoutStart.length - 1] : "";
}

const SCORE_KEYS = [
  "automation_risk",
  "augmentation_potential",
  "ai_dataset_version",
  "ai_model_status",
  "ai_mapping_confidence",
  "ai_is_baseline_estimate",
  "labour_demand",
  "salary_growth",
  "labour_evidence_status",
  "salary_evidence_status",
  "labour_source",
  "salary_source",
  "labour_period",
  "salary_period",
];

const catalogByKot = new Map();
for (const prog of catalog) {
  catalogByKot.set(String(prog.kot_nr ?? ""), prog);
}

const slim = [];
for (const record of kot.records) {
  const kotNr = String(record.kot_nr);
  const catalogMatch = catalogByKot.get(kotNr);
  const isStrictMatch =
    catalogMatch && normalizeTitle(catalogMatch.udbud_titel) === normalizeTitle(record.title);

  const slimScores = {};
  if (isStrictMatch && catalogMatch.scores && typeof catalogMatch.scores === "object") {
    for (const key of SCORE_KEYS) {
      if (catalogMatch.scores[key] !== undefined && catalogMatch.scores[key] !== null) {
        slimScores[key] = catalogMatch.scores[key];
      }
    }
  } else {
    Object.assign(slimScores, {
      automation_risk: 32,
      augmentation_potential: 70,
      ai_dataset_version: "Legacy baseline (not O*NET 31.0-derived)",
      ai_model_status: "PROVENANCE_REQUIRED",
      ai_mapping_confidence: "LOW",
      ai_is_baseline_estimate: true,
    });
  }

  const entry = {
    kot_nr: kotNr,
    udbud_titel: String(record.title),
    by: extractCity(record.title),
    ...(isStrictMatch && catalogMatch.disco_titel
      ? { disco_titel: String(catalogMatch.disco_titel) }
      : {}),
    scores: slimScores,
    ...(isStrictMatch && catalogMatch.skills_hierarchy?.skills?.length
      ? { skills_hierarchy: { skills: catalogMatch.skills_hierarchy.skills.slice(0, 6) } }
      : {}),
  };
  slim.push(entry);
}

fs.writeFileSync(outPath, JSON.stringify(slim));
const bytes = fs.statSync(outPath).size;
console.log(`Generated ${outPath}: ${slim.length} active programmes (${(bytes / 1024).toFixed(1)} KB)`);
