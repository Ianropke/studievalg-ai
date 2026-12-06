import { NextRequest, NextResponse } from "next/server";
import { getAllPrograms, createProgramSlug } from "@/lib/slugs";
import { getAdmission2026, admission2026Institution } from "@/lib/admissions2026";
import { getEnrichedScores } from "@/lib/domainScoring";
import { getUddannelseszoomByKot } from "@/lib/uddannelseszoom";
import { aiBand, roundAiScore } from "@/lib/aiPresentation";
import { extractProgramCity } from "@/lib/textUtils";
import { DATA_STATUS } from "@/lib/dataStatus";

export const runtime = "nodejs";

const PUBLIC_API_HEADERS = {
  "Cache-Control": "public, max-age=3600, s-maxage=3600",
  "Access-Control-Allow-Origin": "*",
};

function problemResponse(
  status: number,
  code: string,
  title: string,
  detail: string,
  instance: string,
) {
  return NextResponse.json(
    {
      type: `https://uddannelsesindsigt.com/evidens#${code}`,
      title,
      status,
      detail,
      code,
      instance,
    },
    {
      status,
      headers: {
        "Content-Type": "application/problem+json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
      },
    },
  );
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const q = (sp.get("q") || "").trim().toLowerCase();
  const kotFilter = (sp.get("kot") || "").trim();
  const universityFilter = (sp.get("university") || "").trim().toLowerCase();
  const cityFilter = (sp.get("city") || "").trim().toLowerCase();
  const aiOnly = ["1", "true"].includes((sp.get("aiOnly") || "").toLowerCase());

  if (kotFilter && !/^\d{5}$/.test(kotFilter)) {
    return problemResponse(
      400,
      "invalid_kot_parameter",
      "Ugyldigt KOT-nummer",
      "Parameteren 'kot' skal være et 5-cifret KOT-nummer (fx 10110).",
      request.nextUrl.pathname + request.nextUrl.search,
    );
  }

  let maxGpa: number | null = null;
  const rawMaxGpa = sp.get("maxGpa");
  if (rawMaxGpa !== null && rawMaxGpa.trim() !== "") {
    const parsed = Number(rawMaxGpa.replace(",", "."));
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 13) {
      return problemResponse(
        400,
        "invalid_max_gpa",
        "Ugyldigt gennemsnit",
        "Parameteren 'maxGpa' skal være et tal mellem 0 og 13.",
        request.nextUrl.pathname + request.nextUrl.search,
      );
    }
    maxGpa = parsed;
  }

  let limit = 25;
  const rawLimit = sp.get("limit");
  if (rawLimit !== null && rawLimit.trim() !== "") {
    if (!/^\d+$/.test(rawLimit.trim())) {
      return problemResponse(
        400,
        "invalid_limit",
        "Ugyldig limit-parameter",
        "Parameteren 'limit' skal være et heltal mellem 1 og 100.",
        request.nextUrl.pathname + request.nextUrl.search,
      );
    }
    const parsed = Number(rawLimit.trim());
    if (parsed < 1 || parsed > 100) {
      return problemResponse(
        400,
        "invalid_limit",
        "Ugyldig limit-parameter",
        "Parameteren 'limit' skal være et heltal mellem 1 og 100.",
        request.nextUrl.pathname + request.nextUrl.search,
      );
    }
    limit = parsed;
  }

  let offset = 0;
  const rawOffset = sp.get("offset");
  if (rawOffset !== null && rawOffset.trim() !== "") {
    if (!/^\d+$/.test(rawOffset.trim())) {
      return problemResponse(
        400,
        "invalid_offset",
        "Ugyldig offset-parameter",
        "Parameteren 'offset' skal være et heltal >= 0.",
        request.nextUrl.pathname + request.nextUrl.search,
      );
    }
    offset = Number(rawOffset.trim());
  }

  const activePrograms = getAllPrograms().filter(
    (program) => getAdmission2026(program).kind === "matched",
  );

  const filtered = activePrograms.filter((program) => {
    const kotNr = String(program.kot_nr || "");
    const title = String(program.udbud_titel || "");
    const institution = admission2026Institution(program);
    const city = extractProgramCity(title);
    const admission = getAdmission2026(program);
    const threshold = admission.kind === "matched" ? admission.record.threshold : null;
    const enriched = getEnrichedScores(title, program.scores);

    if (kotFilter && kotNr !== kotFilter) return false;
    if (universityFilter && !institution.toLowerCase().includes(universityFilter)) return false;
    if (cityFilter && !city.toLowerCase().includes(cityFilter)) return false;
    if (maxGpa !== null && threshold !== null && threshold > maxGpa) return false;
    if (aiOnly && !enriched.ranking_eligible.ai) return false;

    if (q) {
      const hay = `${kotNr} ${title} ${institution} ${city}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });

  const pageItems = filtered.slice(offset, offset + limit).map((program) => {
    const kotNr = String(program.kot_nr || "");
    const title = String(program.udbud_titel || "");
    const institution = admission2026Institution(program);
    const city = extractProgramCity(title);
    const slug = createProgramSlug(program);
    const admission = getAdmission2026(program);
    const record = admission.kind === "matched" ? admission.record : null;
    const enriched = getEnrichedScores(title, program.scores);
    const uz = getUddannelseszoomByKot(kotNr);
    const uzKand = uz?.kandidat_udfald ?? null;
    const outcomeIsKandidat = Boolean(
      uz &&
        uz.maanedloen_nyudd === null &&
        uz.ledighed_nyudd_pct === null &&
        uzKand &&
        (uzKand.maanedloen_nyudd !== null || uzKand.ledighed_nyudd_pct !== null),
    );

    return {
      kot_nr: kotNr,
      title,
      institution,
      city,
      slug,
      canonical_url: `https://uddannelsesindsigt.com/uddannelse/${slug}`,
      admissions_2026: {
        epistemic_status: "OBSERVED" as const,
        source: "UFM/KOT 2026",
        kvote1_raw: record?.kvote1_raw ?? null,
        threshold: record?.threshold ?? null,
        admission_threshold_numeric: record?.threshold ?? null,
        standby_raw: record?.standby_raw ?? null,
      },
      uddannelseszoom_2026: uz
        ? {
            epistemic_status: "OBSERVED" as const,
            source: "UFM/DST Uddannelseszoom (2026-06-19)",
            ug_url: uz.ug_url,
            afbrud_pct: uz.afbrud_pct,
            maanedloen_nyudd: uz.maanedloen_nyudd ?? uzKand?.maanedloen_nyudd ?? null,
            ledighed_nyudd_pct: uz.ledighed_nyudd_pct ?? uzKand?.ledighed_nyudd_pct ?? null,
            outcome_is_kandidat: outcomeIsKandidat,
            praktik_pct: uz.praktik_pct,
          }
        : null,
      ai_indicator: enriched.ranking_eligible.ai
        ? {
            epistemic_status: "CROSSWALK_OR_MODEL" as const,
            available: true,
            model_version: DATA_STATUS.scoring.methodologyVersion,
            dataset: "O*NET 31.0",
            ai_resilience_rounded: roundAiScore(enriched.ai_resilience),
            band: aiBand(enriched.ai_resilience),
            caveat: "Modelbaseret opgaveindikator (US O*NET 31.0 via ESCO/DISCO-08), ikke jobprognose.",
          }
        : {
            epistemic_status: "PROVENANCE_REQUIRED" as const,
            available: false,
          },
    };
  });

  return NextResponse.json(
    {
      api_version: "1.0",
      dataset_version: DATA_STATUS.scoring.methodologyVersion,
      admissions_year: 2026,
      total_active_programmes: activePrograms.length,
      total_matched: filtered.length,
      limit,
      offset,
      items: pageItems,
    },
    { headers: PUBLIC_API_HEADERS },
  );
}
