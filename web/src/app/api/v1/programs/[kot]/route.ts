import { NextRequest, NextResponse } from "next/server";
import { getAllPrograms, createProgramSlug } from "@/lib/slugs";
import { getAdmission2026, admission2026Institution } from "@/lib/admissions2026";
import { buildAdmissionsHistory } from "@/lib/admissionsHistory";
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

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ kot: string }> },
) {
  const { kot } = await context.params;
  const trimmedKot = String(kot || "").trim();

  if (!/^\d{5}$/.test(trimmedKot)) {
    return NextResponse.json(
      {
        type: "https://uddannelsesindsigt.com/evidens#invalid_kot_parameter",
        title: "Ugyldigt KOT-nummer",
        status: 400,
        detail: "KOT-nummeret i stien skal være præcis 5 cifre (fx /api/v1/programs/10110).",
        code: "invalid_kot_parameter",
        instance: request.nextUrl.pathname,
      },
      {
        status: 400,
        headers: {
          "Content-Type": "application/problem+json; charset=utf-8",
          "Access-Control-Allow-Origin": "*",
        },
      },
    );
  }

  const activeMatch = getAllPrograms().find(
    (program) =>
      String(program.kot_nr) === trimmedKot && getAdmission2026(program).kind === "matched",
  );

  if (!activeMatch) {
    return NextResponse.json(
      {
        type: "https://uddannelsesindsigt.com/evidens#program_not_found",
        title: "Uddannelsen blev ikke fundet i 2026-optaget",
        status: 404,
        detail: `KOT-nummer ${trimmedKot} findes ikke som aktivt udbud i KOT 2026-kataloget.`,
        code: "program_not_found",
        instance: request.nextUrl.pathname,
      },
      {
        status: 404,
        headers: {
          "Content-Type": "application/problem+json; charset=utf-8",
          "Access-Control-Allow-Origin": "*",
        },
      },
    );
  }

  const title = String(activeMatch.udbud_titel || "");
  const institution = admission2026Institution(activeMatch);
  const city = extractProgramCity(title);
  const slug = createProgramSlug(activeMatch);
  const admission = getAdmission2026(activeMatch);
  const record = admission.kind === "matched" ? admission.record : null;
  const history = buildAdmissionsHistory(activeMatch, admission);
  const enriched = getEnrichedScores(title, activeMatch.scores);
  const uz = getUddannelseszoomByKot(trimmedKot);

  return NextResponse.json(
    {
      kot_nr: trimmedKot,
      title,
      institution,
      city,
      slug,
      canonical_url: `https://uddannelsesindsigt.com/uddannelse/${slug}`,
      admissions_2026: {
        epistemic_status: "OBSERVED",
        source: "UFM/KOT 2026",
        kvote1_raw: record?.kvote1_raw ?? null,
        threshold: record?.threshold ?? null,
        standby_raw: record?.standby_raw ?? null,
      },
      admissions_history: history,
      uddannelseszoom_2026: uz
        ? {
            epistemic_status: "OBSERVED",
            source: "Uddannelses- og Forskningsstyrelsen (Uddannelseszoom / DST, 2026-06-19)",
            ...uz,
          }
        : null,
      ai_indicator: enriched.ranking_eligible.ai
        ? {
            epistemic_status: "CROSSWALK_OR_MODEL",
            available: true,
            model_version: DATA_STATUS.scoring.methodologyVersion,
            dataset: "O*NET 31.0",
            ai_resilience_rounded: roundAiScore(enriched.ai_resilience),
            band: aiBand(enriched.ai_resilience),
            caveat: "Modelbaseret opgaveindikator (US O*NET 31.0 via ESCO/DISCO-08), ikke jobprognose.",
          }
        : {
            epistemic_status: "PROVENANCE_REQUIRED",
            available: false,
          },
      epistemic_notice:
        "KOT-optagelsestal og Uddannelseszoom-registertal er historiske observationer og ikke personlige garantier. AI-indikatoren er et frivilligt opgavebaseret modelestimat (O*NET 31.0).",
    },
    { headers: PUBLIC_API_HEADERS },
  );
}
