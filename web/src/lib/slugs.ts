import fs from "node:fs";
import path from "node:path";
import kot2026 from "../data/kot2026.json";
import {
  type CatalogProgramItem,
  slugify,
  createProgramSlug,
  findProgramBySlug,
} from "./slugUtils";

export { type CatalogProgramItem, slugify, createProgramSlug, findProgramBySlug };

let cachedCatalog: CatalogProgramItem[] | null = null;

const normalizeTitle = (value: string) =>
  value.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();

function extractCity(title: string): string {
  const parts = String(title || "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  const withoutStart = parts.filter(
    (part) => !/^studiestart:/i.test(part) && !/^study start:/i.test(part),
  );
  return withoutStart.length >= 2 ? withoutStart[withoutStart.length - 1] : "Danmark";
}

function loadServerCatalog(): CatalogProgramItem[] {
  if (cachedCatalog) return cachedCatalog;
  const filePath = path.join(process.cwd(), "public", "data", "all_programs_catalog.json");
  const raw = fs.readFileSync(filePath, "utf8");
  const legacyCatalog = JSON.parse(raw) as CatalogProgramItem[];
  const byKot = new Map(legacyCatalog.map((item) => [String(item.kot_nr ?? ""), item]));

  const combined: CatalogProgramItem[] = [];
  const usedSlugs = new Set<string>();

  // 1. Canonical active 2026 programmes (all 957 official KOT 2026 records)
  for (const record of kot2026.records) {
    const kotNr = String(record.kot_nr);
    const match = byKot.get(kotNr);
    const isStrictMatch =
      match !== undefined &&
      normalizeTitle(String(match.udbud_titel ?? "")) === normalizeTitle(record.title);

    const activeItem: CatalogProgramItem = isStrictMatch
      ? match
      : {
          kot_nr: kotNr,
          udbud_titel: record.title,
          by: extractCity(record.title),
          kvotient_2026: record.threshold !== null ? record.threshold : record.kvote1_raw,
          latest_kvotient: record.threshold !== null ? record.threshold : record.kvote1_raw,
          disco08: "DEFAULT",
          scores: {
            automation_risk: 32,
            augmentation_potential: 70,
            ai_dataset_version: "Legacy baseline (not O*NET 31.0-derived)",
            ai_model_status: "PROVENANCE_REQUIRED",
            ai_mapping_confidence: "LOW",
            ai_is_baseline_estimate: true,
          },
          rag_evidence: [],
        };

    usedSlugs.add(createProgramSlug(activeItem));
    combined.push(activeItem);
  }

  // 2. Append archived legacy rows only when their slug is distinct from active 2026 slugs
  for (const item of legacyCatalog) {
    const slug = createProgramSlug(item);
    if (!usedSlugs.has(slug)) {
      usedSlugs.add(slug);
      combined.push(item);
    }
  }

  cachedCatalog = combined;
  return cachedCatalog;
}

export function getAllPrograms(): CatalogProgramItem[] {
  return loadServerCatalog();
}

export function getProgramBySlug(slug: string): CatalogProgramItem | null {
  return findProgramBySlug(loadServerCatalog(), slug);
}
