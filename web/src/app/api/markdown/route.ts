import { NextRequest, NextResponse } from "next/server";
import { AI_RESEARCH_INSIGHTS, AI_RESEARCH_UPDATED_AT, STATUS_LABELS } from "@/lib/aiResearch";
import { DATA_STATUS } from "@/lib/dataStatus";
import { BROWSE_COVERAGE } from "@/lib/browseCoverage";
import { GUIDE_CONFIGS } from "@/lib/guides";
import { STUDY_NEWS } from "@/lib/studyNews";
import { getProgramBySlug, createProgramSlug } from "@/lib/slugs";
import { LIST_CONFIGS, getListData } from "@/lib/lists";
import { admission2026Institution, admission2026Label, getAdmission2026 } from "@/lib/admissions2026";
import { buildAdmissionsHistory } from "@/lib/admissionsHistory";
import { getEnrichedScores } from "@/lib/domainScoring";
import { aiBand, roundAiScore } from "@/lib/aiPresentation";
import { formatDkk, formatLikert, formatPct, getUddannelseszoomByKot } from "@/lib/uddannelseszoom";
import evidenceRegistry from "@/data/evidence_knowledge_base.json";

export const runtime = "nodejs";

function safeDecodeSegment(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

function markdownResponse(body: string, status = 200) {
  return new NextResponse(body, {
    status,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Vary: "Accept",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
      "X-Robots-Tag": "noindex",
    },
  });
}

function renderHomeMarkdown(): string {
  return [
    "# Uddannelsesindsigt",
    "",
    "> Uafhængig dansk beslutningsstøtte til videregående uddannelser med officielle KOT 2026-optagelsestal, observerede registerdata fra Uddannelseszoom (UFM/DST) og et valgfrit O*NET 31.0-modelperspektiv på AI og arbejde.",
    "",
    `- **Kanonisk URL:** https://uddannelsesindsigt.com/`,
    `- **Aktive 2026-udbud (KOT):** ${BROWSE_COVERAGE.programmeCount} af 957`,
    `- **Uddannelseszoom 2026 (observerede registertal):** 731 af 957 entydigt matchet`,
    `- **AI-modeldækning (${DATA_STATUS.scoring.methodologyVersion}):** ${BROWSE_COVERAGE.aiProgrammeCount} af ${BROWSE_COVERAGE.programmeCount} aktive udbud (${DATA_STATUS.scoring.mappedProgrammeCount} af ${DATA_STATUS.catalogue.programmeCount.toLocaleString("da-DK")} arkivudbud)`,
    "",
    "## Maskinlæsbare indgange for agenter & LLM'er",
    "",
    "- `/llms.txt` & `/llms-full.txt`: Overblik, epistemiske regler og citeringsvejledning",
    "- `GET /api/v1/programs`: Søg og filtrér alle 957 aktive 2026-uddannelser (`q`, `kot`, `maxGpa`, `university`, `city`, `aiOnly`, `limit`, `offset`)",
    "- `GET /api/v1/programs/{kot}`: Fuld profil med KOT 2019–2026 historik, Uddannelseszoom-udfald og O*NET-status",
    "- `/openapi.json`: OpenAPI 3.1-specifikation",
    "- `/.well-known/api-catalog`: RFC 9727 API-katalog (`application/linkset+json`)",
    "",
    "## Centrale sider",
    "",
    "- [AI-analyse](https://uddannelsesindsigt.com/analyse)",
    "- [Evidens & metode](https://uddannelsesindsigt.com/evidens)",
    "- [Guides & nyt om studievalg](https://uddannelsesindsigt.com/guides)",
    "- [Sammenlign uddannelser](https://uddannelsesindsigt.com/sammenlign)",
    "- [Om Uddannelsesindsigt](https://uddannelsesindsigt.com/om-os)",
    "",
  ].join("\n");
}

function renderAnalyseMarkdown(): string {
  const lines = [
    "# AI-analyse til dit uddannelsesvalg",
    "",
    `Seneste tilføjelse: ${AI_RESEARCH_UPDATED_AT}`,
    "",
    "> Kortene er baggrundsviden og indgår ikke skjult i rangeringen af enkelte uddannelser.",
    "",
  ];
  for (const card of AI_RESEARCH_INSIGHTS) {
    lines.push(`## ${card.value} — ${card.title}`);
    lines.push(`- **Type:** ${STATUS_LABELS[card.status]} · **Geografi:** ${card.geography} · **Udgivet:** ${card.published}`);
    lines.push(`- **Resumé:** ${card.summary}`);
    lines.push(`- **Betydning for studievælgere:** ${card.meaningForStudents}`);
    lines.push(`- **Begrænsning:** ${card.caution}`);
    lines.push(`- **Kilde:** [${card.sourceLabel}](${card.sourceUrl})`);
    lines.push("");
  }
  return lines.join("\n");
}

function renderEvidensMarkdown(): string {
  return [
    "# Bag om dine scorer — Kilder & metode",
    "",
    `- **Modelversion:** ${DATA_STATUS.scoring.methodologyVersion} (opdateret ${DATA_STATUS.scoring.updatedLabel})`,
    `- **Optagelsesdata:** ${DATA_STATUS.catalogue.admissionsUpdatedLabel}`,
    `- **Kilderegister:** ${evidenceRegistry.total_sources} registrerede referencer i ${evidenceRegistry.levels_count} niveauer`,
    `- **AI-dækning:** ${DATA_STATUS.scoring.mappedProgrammeCount} af ${DATA_STATUS.catalogue.programmeCount.toLocaleString("da-DK")} arkivudbud (${BROWSE_COVERAGE.aiProgrammeCount} af ${BROWSE_COVERAGE.programmeCount} aktive 2026-udbud)`,
    "",
    "## Niveau 1: Optagelses- og registerdata (OBSERVERET)",
    "",
    "- **KOT 2026:** Dækker alle 957 officielle optagelsesområder (879 direkte katalogmatch + 78 nyere/omdøbte 2026-udbud uden nedarvede AI-scorer), suppleret af officielle KOT-hovedtal for 2022–2023 og katalogets 2019–2025 arkiv.",
    "- **Uddannelseszoom (juni 2026, UFM/DST):** Observeret månedsløn (inkl. 25–75% spænd og 10-årsløn), dimittendledighed, 1.-års frafald, praktikandel og studietrivsel for 731 af 957 aktive udbud efter entydigt institutions-, titel- og kommunematch.",
    "",
    "## Niveau 2: AI-modelindikator (CROSSWALK_OR_MODEL)",
    "",
    "- Beregnes deterministisk ud fra US O*NET 31.0 Work Activities koblet via O*NET-ESCO/ISCO og dokumenterede eller lovregulerede DISCO-08-koblinger.",
    "- Formel: `ai_resilience = clamp(0.75 * (1 - automation_risk) + 0.25 * augmentation_potential, 10, 100)`.",
    "- Estimatet er ikke en job- eller arbejdsløshedsprognose for enkeltuddannelser.",
    "",
    "## Maskinlæsbar API-adgang",
    "",
    "- OpenAPI: https://uddannelsesindsigt.com/openapi.json",
    "- JSON endpoint: https://uddannelsesindsigt.com/api/v1/programs",
    "",
  ].join("\n");
}

function renderGuidesIndexMarkdown(): string {
  const lines = [
    "# Guides og nyt om studievalg",
    "",
    "## Praktiske guides",
    "",
  ];
  for (const guide of Object.values(GUIDE_CONFIGS)) {
    lines.push(`- [${guide.title}](https://uddannelsesindsigt.com/guides/${guide.slug}) — ${guide.description}`);
  }
  lines.push("", "## Nyt om studievalg", "");
  for (const article of STUDY_NEWS) {
    lines.push(`- [${article.title}](https://uddannelsesindsigt.com/guides/${article.slug}) (${article.publishedAt}) — ${article.description}`);
  }
  lines.push("");
  return lines.join("\n");
}

function renderGuideSlugMarkdown(slug: string): string | null {
  const newsArticle = STUDY_NEWS.find((item) => item.slug === slug);
  const guide = newsArticle ?? GUIDE_CONFIGS[slug];
  if (!guide) return null;
  const lines = [
    `# ${guide.title}`,
    "",
    `> ${guide.intro}`,
    "",
    `- **Kanonisk URL:** https://uddannelsesindsigt.com/guides/${guide.slug}`,
  ];
  if (newsArticle) {
    lines.push(`- **Publiceret:** ${newsArticle.publishedAt}`);
    lines.push(`- **Primær kilde:** [${newsArticle.source.publisher}: ${newsArticle.source.title}](${newsArticle.source.href}) (${newsArticle.source.dateLabel})`);
    for (const extra of newsArticle.additionalSources ?? []) {
      lines.push(`- **Supplerende kilde:** [${extra.publisher}: ${extra.title}](${extra.href}) (${extra.dateLabel})`);
    }
  }
  lines.push("");
  for (const section of guide.sections) {
    lines.push(`## ${section.title}`, "");
    for (const p of section.paragraphs) lines.push(p, "");
    if (section.bullets?.length) {
      for (const b of section.bullets) lines.push(`- ${b}`);
      lines.push("");
    }
  }
  return lines.join("\n");
}

function renderOmOsMarkdown(): string {
  return [
    "# Om Uddannelsesindsigt",
    "",
    "- **Ansvarlig & grundlægger:** Ian Røpke",
    "- **Kildekode:** https://github.com/Ianropke/studievalg-ai",
    "- **Formål:** Uafhængig, reklamefri dansk beslutningsstøtte til studievælgere med tydelig adskillelse mellem observerede officielle registertal (UFM KOT, Uddannelseszoom, Danmarks Statistik) og opgavebaserede AI-modelestimater (O*NET 31.0).",
    "",
  ].join("\n");
}

function renderProgramMarkdown(slug: string): string | null {
  const prog = getProgramBySlug(slug);
  if (!prog) return null;

  const title = String(prog.udbud_titel || "Uddannelse");
  const kot = String(prog.kot_nr || "");
  const inst = admission2026Institution(prog);
  const admission = getAdmission2026(prog);
  const isArchived = admission.kind !== "matched";
  const kv = admission2026Label(admission);
  const history = buildAdmissionsHistory(prog, admission);
  const enriched = getEnrichedScores(title, prog.scores);
  const uz = !isArchived ? getUddannelseszoomByKot(kot) : null;
  const uzKand = uz?.kandidat_udfald ?? null;

  const lines = [
    `# ${title}`,
    "",
    `- **Institution:** ${inst}`,
    `- **KOT-nummer:** ${kot}`,
    `- **Status:** ${isArchived ? "Arkiveret (ikke aktivt i KOT 2026)" : "Aktivt KOT 2026-udbud"}`,
    `- **Kvote 1 (2026):** ${kv}${history.standby2026 ? ` (Standby: ${history.standby2026})` : ""}`,
    `- **Kanonisk URL:** https://uddannelsesindsigt.com/uddannelse/${slug}`,
    ...(!isArchived ? [`- **JSON API:** https://uddannelsesindsigt.com/api/v1/programs/${kot}`] : []),
    "",
  ];

  if (!isArchived && history.points.length > 0) {
    lines.push("## Adgangskvotient-historik (2019–2026)", "");
    for (const pt of history.points) {
      lines.push(`- **${pt.year}:** ${pt.label}${pt.standby ? ` (standby: ${pt.standby})` : ""}`);
    }
    if (history.deltaLabel) lines.push("", `Ændring 2025→2026: ${history.deltaLabel}.`);
    lines.push("");
  }

  if (!isArchived) {
    lines.push("## Observerede registertal · Uddannelseszoom (UFM / DST, juni 2026)", "");
    if (uz) {
      const outcomeIsKand = Boolean(
        uz.maanedloen_nyudd === null &&
          uz.ledighed_nyudd_pct === null &&
          uzKand &&
          (uzKand.maanedloen_nyudd !== null || uzKand.ledighed_nyudd_pct !== null),
      );
      const pay = uz.maanedloen_nyudd ?? uzKand?.maanedloen_nyudd ?? null;
      const unemp = uz.ledighed_nyudd_pct ?? uzKand?.ledighed_nyudd_pct ?? null;
      if (outcomeIsKand && uzKand) {
        lines.push(`> Frafald og studiehverdag gælder bacheloren. Da ${uzKand.overgang_pct ?? "hovedparten"}% fortsætter på **${uzKand.titel}** (${uzKand.inst}), gælder løn og ledighed denne kandidatoverbygning.`, "");
      }
      lines.push(`- **Månedsløn, nyuddannet${outcomeIsKand ? " (efter kandidat)" : ""}:** ${formatDkk(pay)}`);
      lines.push(`- **Dimittendledighed${outcomeIsKand ? " (efter kandidat)" : ""}:** ${formatPct(unemp)}`);
      lines.push(`- **1.-års frafald:** ${formatPct(uz.afbrud_pct)}`);
      lines.push(`- **Praktikandel:** ${formatPct(uz.praktik_pct, 1)} · **Studieforbrug:** ${uz.tidsforbrug_timer ?? "Ikke oplyst"} t/uge · **Studiejob:** ${formatPct(uz.studiejob_pct)}`);
      if (uz.fagligmiljo_likert !== null) {
        lines.push(`- **Studietrivsel (1–5):** Fagligt miljø ${formatLikert(uz.fagligmiljo_likert)} · Socialt miljø ${formatLikert(uz.socialtmiljo_likert)} · Ruster til job ${formatLikert(uz.ruster_til_job_likert)}`);
      }
      if (uz.ug_url) lines.push(`- **Adgangskrav & studieopbygning (UG.dk):** ${uz.ug_url}`);
    } else {
      lines.push("Registertal fra Uddannelseszoom er endnu ikke tilgængelige for dette udbud.");
    }
    lines.push("");
  }

  lines.push("## AI-perspektiv (modelindikator)", "");
  if (enriched.ranking_eligible.ai) {
    lines.push(`- **Kategori:** ${aiBand(enriched.ai_resilience)} AI-robusthed (ca. ${roundAiScore(enriched.ai_resilience)}/100)`);
    lines.push(`- **Epistemisk status:** CROSSWALK_OR_MODEL (${DATA_STATUS.scoring.methodologyVersion}, US O*NET 31.0 via ESCO/DISCO-08)`);
    lines.push("- **Forbehold:** Modelestimat af arbejdsopgaver — ikke en job- eller ledighedsprognose.");
  } else {
    lines.push("- **Status:** Ikke tilgængeligt (`PROVENANCE_REQUIRED` — ingen dokumenteret DISCO-08-kobling).");
  }
  lines.push("");

  return lines.join("\n");
}

function renderListMarkdown(slug: string): string | null {
  const listData = getListData(slug);
  if (!listData) return null;

  const { config, items } = listData;
  const isModel = slug.includes("ai-");
  const provenanceLabel = isModel
    ? `CROSSWALK_OR_MODEL (${DATA_STATUS.scoring.methodologyVersion}, US O*NET 31.0)`
    : config.dataKind === "observed_register"
      ? "OBSERVED (UFM Uddannelseszoom juni 2026 + KOT 2026)"
      : "OBSERVED (KOT 2026)";

  const lines = [
    `# ${config.title}`,
    "",
    `> ${config.description}`,
    "",
    `- **Kanonisk URL:** https://uddannelsesindsigt.com/lister/${config.slug}`,
    `- **Epistemisk status:** ${provenanceLabel}`,
    `- **Målepunkt:** ${config.metricLabel}`,
    `- **Metode & forbehold:** ${config.introHedge}`,
    "",
    "## Rangering",
    "",
  ];

  for (const item of items) {
    const inst = admission2026Institution(item.program);
    const kv = admission2026Label(getAdmission2026(item.program));
    const itemSlug = createProgramSlug(item.program);
    lines.push(
      `${item.rank}. **${item.program.udbud_titel}** (${inst}, KOT ${item.program.kot_nr || "–"}) — **${config.metricLabel}: ${item.valueDisplay}** · Kvote 1 (2026): ${kv}${item.secondaryLabel ? ` · ${item.secondaryLabel}` : ""} ([Profil](https://uddannelsesindsigt.com/uddannelse/${itemSlug}))`,
    );
  }

  if (config.readerQuestions?.length) {
    lines.push("", "## Spørgsmål og svar", "");
    for (const qa of config.readerQuestions) {
      lines.push(`### ${qa.question}`, "", qa.answer, "");
    }
  }

  lines.push(
    "",
    "## Andre statistiske toplister",
    "",
    ...Object.values(LIST_CONFIGS)
      .filter((c) => c.slug !== slug)
      .map((c) => `- [${c.title}](https://uddannelsesindsigt.com/lister/${c.slug})`),
    "",
  );
  return lines.join("\n");
}

export async function GET(request: NextRequest) {
  const rawPath = (request.nextUrl.searchParams.get("path") || "/").trim();
  const cleanPath = rawPath === "/" ? "/" : rawPath.replace(/\/+$/, "");

  if (cleanPath === "/") return markdownResponse(renderHomeMarkdown());
  if (cleanPath === "/analyse") return markdownResponse(renderAnalyseMarkdown());
  if (cleanPath === "/evidens") return markdownResponse(renderEvidensMarkdown());
  if (cleanPath === "/guides") return markdownResponse(renderGuidesIndexMarkdown());
  if (cleanPath === "/om-os") return markdownResponse(renderOmOsMarkdown());

  if (cleanPath.startsWith("/guides/")) {
    const slug = safeDecodeSegment(cleanPath.slice("/guides/".length));
    if (slug === null) return markdownResponse("# Ugyldig sti\n\nStien kunne ikke afkodes.\n", 400);
    const md = renderGuideSlugMarkdown(slug);
    if (!md) return markdownResponse(`# Ikke fundet\n\nGuiden \`${slug}\` findes ikke.\n`, 404);
    return markdownResponse(md);
  }

  if (cleanPath.startsWith("/lister/")) {
    const slug = safeDecodeSegment(cleanPath.slice("/lister/".length));
    if (slug === null) return markdownResponse("# Ugyldig sti\n\nStien kunne ikke afkodes.\n", 400);
    const md = renderListMarkdown(slug);
    if (!md) return markdownResponse(`# Ikke fundet\n\nListen \`${slug}\` findes ikke.\n`, 404);
    return markdownResponse(md);
  }

  if (cleanPath.startsWith("/uddannelse/")) {
    const slug = safeDecodeSegment(cleanPath.slice("/uddannelse/".length));
    if (slug === null) return markdownResponse("# Ugyldig sti\n\nStien kunne ikke afkodes.\n", 400);
    const md = renderProgramMarkdown(slug);
    if (!md) return markdownResponse(`# Ikke fundet\n\nUddannelsen \`${slug}\` findes ikke.\n`, 404);
    return markdownResponse(md);
  }

  return markdownResponse(
    `# Markdown-version ikke tilgængelig\n\nStien \`${cleanPath}\` understøttes ikke som Markdown. Se \`/llms.txt\` eller \`/api/v1/programs\`.\n`,
    404,
  );
}
