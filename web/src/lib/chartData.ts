import "server-only";
import { getAllPrograms, createProgramSlug } from "./slugs";
import {
  admission2026Institution,
  admission2026Label,
  admission2026Threshold,
  getAdmission2026,
} from "./admissions2026";
import { extractProgramCity } from "./textUtils";
import { stripStudyStart } from "./seoHelpers";
import { getEnrichedScores, type RawProgramScores } from "./domainScoring";
import { roundAiScore } from "./aiPresentation";
import { getUddannelseszoomByKot, resolveUddannelseszoomOutcomes } from "./uddannelseszoom";
import {
  classifyInterestArea,
  classifyRegion,
  type CompactProgramRecord,
} from "./directionQuiz";

export function getCompactActivePrograms(): CompactProgramRecord[] {
  const results: CompactProgramRecord[] = [];
  for (const program of getAllPrograms()) {
    const admission = getAdmission2026(program);
    if (admission.kind !== "matched") continue;
    const kotNr = String(program.kot_nr ?? "");
    const title = String(program.udbud_titel ?? "");
    const shortTitle = stripStudyStart(title).split(",")[0].trim() || stripStudyStart(title);
    const institution = admission2026Institution(program);
    const city = extractProgramCity(title);
    const threshold = admission2026Threshold(admission);
    const allAdmitted = threshold === null && /alle optaget/i.test(admission.record.kvote1_raw);
    const outcomes = resolveUddannelseszoomOutcomes(getUddannelseszoomByKot(kotNr));
    const enriched = getEnrichedScores(title, program.scores as RawProgramScores);

    results.push({
      kotNr,
      slug: createProgramSlug(program),
      title,
      shortTitle,
      institution,
      city,
      kvLabel: admission2026Label(admission),
      threshold,
      allAdmitted,
      payNyudd: outcomes?.payNyudd ?? null,
      pay10Aar: outcomes?.pay10Aar ?? null,
      unempNyuddPct: outcomes?.unempNyuddPct ?? null,
      afbrudPct: outcomes?.afbrudPct ?? null,
      outcomeIsKandidat: outcomes?.outcomeIsKandidat ?? false,
      aiScore: enriched.ranking_eligible.ai ? roundAiScore(enriched.ai_resilience) : null,
      interestArea: classifyInterestArea(title, String(program.disco_titel ?? "")),
      region: classifyRegion(city, institution),
    });
  }
  return results;
}
