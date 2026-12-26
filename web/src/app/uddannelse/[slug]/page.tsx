import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Metadata } from "next";
import { getAllPrograms, getProgramBySlug, createProgramSlug } from "@/lib/slugs";
import { getEnrichedScores } from "@/lib/domainScoring";
import { DEFAULT_SOCIAL_IMAGE } from "@/lib/siteMetadata";
import { ScoreDisclosure } from "@/components/ScoreDisclosure";
import { EvidenceList, withoutUnverifiedAdmissionsEvidence } from "@/components/EvidenceList";
import { DATA_STATUS } from "@/lib/dataStatus";
import { normalizeProgramName } from "@/lib/programName";
import { aiBand, roundAiScore } from "@/lib/aiPresentation";
import { admission2026Institution, admission2026Label, getAdmission2026 } from "@/lib/admissions2026";
import { ProgramDetailActions } from "@/components/ProgramDetailActions";
import { buildProgramMetaDescription, buildProgramSeoTitle } from "@/lib/seoHelpers";
import { buildAdmissionsHistory, buildProgramFaq } from "@/lib/admissionsHistory";
import {
  formatDkk,
  formatLikert,
  formatPct,
  getUddannelseszoomByKot,
} from "@/lib/uddannelseszoom";

export async function generateStaticParams() {
  const all = getAllPrograms();
  return all.map((prog) => ({
    slug: createProgramSlug(prog),
  }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const prog = getProgramBySlug(slug);

  if (!prog) {
    return {
      title: "Uddannelsen blev ikke fundet | Uddannelsesindsigt",
    };
  }

  const title = prog.udbud_titel || "Uddannelse";
  const inst = admission2026Institution(prog);
  const admission = getAdmission2026(prog);
  const isArchived = admission.kind !== "matched";
  const kv = admission2026Label(admission);
  const enriched = getEnrichedScores(title, prog.scores);
  const robust = enriched.ai_resilience;
  const aiEligible = enriched.ranking_eligible.ai;
  const aiBandLabel = aiBand(robust);
  const seoTitle = buildProgramSeoTitle({
    title,
    institution: inst,
    kvotientLabel: kv,
    isArchived,
  });
  const seoDescription = buildProgramMetaDescription({
    title,
    institution: inst,
    kvotientLabel: kv,
    standbyRaw: admission.kind === "matched" ? admission.record.standby_raw : null,
    isArchived,
    aiEligible,
    aiBandLabel,
  });

  return {
    title: seoTitle,
    description: seoDescription,
    ...(isArchived ? { robots: { index: false, follow: true } } : {}),
    alternates: {
      canonical: `https://uddannelsesindsigt.com/uddannelse/${slug}`,
    },
    openGraph: {
      title: seoTitle,
      description: seoDescription,
      url: `https://uddannelsesindsigt.com/uddannelse/${slug}`,
      siteName: "Uddannelsesindsigt",
      locale: "da_DK",
      type: "website",
      images: [DEFAULT_SOCIAL_IMAGE],
    },
  };
}

export default async function UddannelsePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const prog = getProgramBySlug(slug);

  if (!prog) {
    notFound();
  }

  const title = prog.udbud_titel || "Uddannelse";
  const inst = admission2026Institution(prog);
  const kot = String(prog.kot_nr || "");
  const admission = getAdmission2026(prog);
  const kv = admission2026Label(admission);

  const enriched = getEnrichedScores(title, prog.scores);
  const robustScore = enriched.ai_resilience;
  const aiEligible = enriched.ranking_eligible.ai;
  const roundedRobustScore = roundAiScore(robustScore);
  const isArchived = admission.kind !== "matched";
  const history = buildAdmissionsHistory(prog, admission);
  const uz = !isArchived ? getUddannelseszoomByKot(kot) : null;
  const uzKand = uz?.kandidat_udfald ?? null;
  const outcomePay = uz?.maanedloen_nyudd ?? uzKand?.maanedloen_nyudd ?? null;
  const outcomePayP25 = uz?.maanedloen_nyudd !== null && uz?.maanedloen_nyudd !== undefined ? uz.maanedloen_nyudd_p25 : (uzKand?.maanedloen_nyudd_p25 ?? null);
  const outcomePayP75 = uz?.maanedloen_nyudd !== null && uz?.maanedloen_nyudd !== undefined ? uz.maanedloen_nyudd_p75 : (uzKand?.maanedloen_nyudd_p75 ?? null);
  const outcomePayPeriod = uz?.maanedloen_nyudd !== null && uz?.maanedloen_nyudd !== undefined ? uz.maanedloen_nyudd_periode : (uzKand?.maanedloen_nyudd_periode ?? null);
  const outcomePayN = uz?.maanedloen_nyudd !== null && uz?.maanedloen_nyudd !== undefined ? uz.maanedloen_nyudd_n : (uzKand?.maanedloen_nyudd_n ?? null);
  const outcomePay10 = uz?.maanedloen_10aar ?? uzKand?.maanedloen_10aar ?? null;
  const outcomeUnemp = uz?.ledighed_nyudd_pct ?? uzKand?.ledighed_nyudd_pct ?? null;
  const outcomeUnempPeriod = uz?.ledighed_nyudd_pct !== null && uz?.ledighed_nyudd_pct !== undefined ? uz.ledighed_nyudd_periode : (uzKand?.ledighed_nyudd_periode ?? null);
  const outcomeUnempN = uz?.ledighed_nyudd_pct !== null && uz?.ledighed_nyudd_pct !== undefined ? uz.ledighed_nyudd_n : (uzKand?.ledighed_nyudd_n ?? null);
  const outcomeUnemp10 = uz?.ledighed_10aar_pct ?? uzKand?.ledighed_10aar_pct ?? null;
  const outcomeIsKandidat = Boolean(
    uz &&
      uz.maanedloen_nyudd === null &&
      uz.ledighed_nyudd_pct === null &&
      uzKand &&
      (uzKand.maanedloen_nyudd !== null || uzKand.ledighed_nyudd_pct !== null),
  );
  const outcomeBrancher = uz?.brancher?.length ? uz.brancher : (uzKand?.brancher ?? []);
  const outcomeFoerstejob = uz?.foerstejob?.length ? uz.foerstejob : (uzKand?.foerstejob ?? []);
  const outcomePrivatPct = uz?.privat_sektor_pct ?? uzKand?.privat_sektor_pct ?? null;

  const allActiveRelated = getAllPrograms()
    .filter((program) => getAdmission2026(program).kind === "matched" && String(program.kot_nr) !== kot && program.udbud_titel && normalizeProgramName(program.udbud_titel) === normalizeProgramName(title));
  const relatedPrograms = allActiveRelated
    .map((program) => ({ program, slug: createProgramSlug(program) }))
    .slice(0, 4);
  const programFaqs = !isArchived
    ? buildProgramFaq({
        title,
        institution: inst,
        kvotientLabel: kv,
        history,
        relatedCount: allActiveRelated.length,
        relatedInstitutions: allActiveRelated.map((item) => admission2026Institution(item)),
        aiEligible,
        aiBandLabel: aiBand(robustScore),
        roundedAiScore: roundedRobustScore,
        observedPayDkk: outcomePay,
        observedUnemploymentPct: outcomeUnemp,
        observedOutcomeIsKandidat: outcomeIsKandidat,
        observedKandidatTitle: uzKand ? `${uzKand.titel} (${uzKand.inst})` : null,
      })
    : [];

  // Schema.org Structured Data
  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "EducationalOccupationalProgram",
    "name": title,
    "educationalProgramMode": "Full-time",
    "provider": {
      "@type": "EducationalOrganization",
      "name": inst,
      "address": {
        "@type": "PostalAddress",
        "addressCountry": "DK"
      },
    },
    "identifier": kot,
    "description": `Kvote 1 ved optaget i 2026: ${kv}; kontrollér aktuelle oplysninger hos uddannelsesstedet. ${aiEligible ? `${aiBand(robustScore)} AI-robusthed i et tydeligt markeret modelestimat.` : "AI-modelestimat ikke tilgængeligt."}`,
    "url": `https://uddannelsesindsigt.com/uddannelse/${slug}`,
    ...(uz?.ug_url ? { "sameAs": uz.ug_url } : {}),
    ...(outcomePay !== null
      ? {
          "salaryUponCompletion": {
            "@type": "MonetaryAmountDistribution",
            "name": outcomeIsKandidat
              ? `Månedsløn, nyuddannet efter typisk kandidat (${uzKand?.titel || "Uddannelseszoom"})`
              : "Månedsløn, nyuddannet (Uddannelseszoom)",
            "currency": "DKK",
            "duration": "P1M",
            "median": outcomePay,
            ...(outcomePayP25 !== null ? { "percentile25": outcomePayP25 } : {}),
            ...(outcomePayP75 !== null ? { "percentile75": outcomePayP75 } : {}),
          },
        }
      : {}),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Forside",
        "item": "https://uddannelsesindsigt.com"
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Uddannelser",
        "item": "https://uddannelsesindsigt.com"
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": title,
        "item": `https://uddannelsesindsigt.com/uddannelse/${slug}`
      }
    ]
  };

  const faqJsonLd = programFaqs.length > 0
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": programFaqs.map((item) => ({
          "@type": "Question",
          "name": item.question,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": item.answer,
          },
        })),
      }
    : null;

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#12172B] antialiased">
      {/* Schema.org Injection */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}

      <Header />

      {/* Main Content */}
      <main id="main-content" tabIndex={-1} className="max-w-4xl mx-auto px-6 py-10 space-y-8">
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-2 text-xs text-[#545D71]">
          <Link href="/" className="hover:underline">Forside</Link>
          <span>/</span>
          <Link href="/" className="hover:underline">Uddannelser</Link>
          <span>/</span>
          <span className="font-medium text-[#12172B]">{title}</span>
        </nav>

        {isArchived && <aside className="rounded-xl border border-[#D8DBE4] bg-white p-5 text-sm text-[#545D71]"><strong className="block text-[#12172B]">Et ældre uddannelsesopslag</strong><p className="mt-1">Vi har ikke optagelsestal fra 2026 for dette opslag. <Link href="/" className="font-semibold text-[#2563EB] underline">Find uddannelser i søgningen</Link>, eller spørg uddannelsesstedet om dine muligheder.</p></aside>}

        {/* Hero Banner Card */}
        <article className="border border-[#E7E9EF] bg-[#FFFFFF] rounded-2xl p-6 lg:p-8 card-shadow space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start gap-4 pb-6 border-b border-[#E7E9EF]">
            <div className="space-y-2 flex-1">
              <div className="flex items-center gap-2 text-xs text-[#545D71]">
                <span className="font-semibold text-[#2563EB]">{inst}</span>
                <span>•</span>
                <span className="font-mono-data text-[#667085]">KOT {kot}</span>
              </div>
              <h1 className="text-2xl lg:text-3xl font-bold text-[#12172B] tracking-tight font-display">
                {title}
              </h1>
            </div>

            <div className="bg-[#F7F8FA] p-4 rounded-xl border border-[#E7E9EF] text-left md:text-right shrink-0 w-full md:w-auto">
              <span className="text-[11px] text-[#667085] block">Kvote 1 ved optaget i 2026</span>
              <span className="text-2xl font-bold text-[#12172B] font-mono-data">{kv}</span>
              <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full font-semibold bg-[#F7F8FA] text-[#545D71] border border-[#D8DBE4] mt-1 block">
                Historisk optag · kontrollér aktuelle optagelsestal og ledige pladser
              </span>
            </div>
          </div>

          {/* Gem & Sammenlign direkte fra detaljesiden */}
          <ProgramDetailActions kotNr={kot} slug={slug} title={title} isArchived={isArchived} />

          {/* Samlet Kort fortalt & AI-perspektiv */}
          <div className={`rounded-xl border p-5 space-y-2 ${aiEligible ? "border-[#0F9D6E]/25 bg-[#E3F6EE]" : "border-[#D8DBE4] bg-[#F7F8FA]"}`}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#0B7A57]">
                  <span className={`w-2 h-2 rounded-full ${aiEligible ? "bg-[#0F9D6E]" : "bg-[#667085]"}`}></span>
                  <span>Kort fortalt · AI-perspektiv</span>
                </div>
                <h2 className="text-lg font-bold text-[#12172B]">
                  {aiEligible ? `${aiBand(robustScore)} AI-robusthed` : "AI-estimat ikke tilgængeligt"}
                </h2>
              </div>
              {aiEligible && (
                <span className="w-fit rounded-full border border-[#0F9D6E]/30 bg-white px-4 py-2 text-sm font-bold text-[#0B7A57]">
                  ca. {roundedRobustScore}/100
                </span>
              )}
            </div>
            <p className="text-xs leading-relaxed text-[#39594F]">
              {aiEligible
                ? `Modelestimatet beskriver opgavernes mulige møde med AI og er ikke en prognose for uddannelsens værdi, ledighed eller din fremtid. Læs mere om beregningen nedenfor.`
                : "Vi har endnu ikke et AI-estimat for denne uddannelse. Du kan stadig undersøge indhold, studieliv og aktuelle adgangskrav hos uddannelsesstedet."}
            </p>
          </div>

          {/* Dataoverblik Faktaboks (Mono-tal & Seneste Optagelsesdato) */}
          <div className="bg-[#F7F8FA] p-5 rounded-xl border border-[#E7E9EF] space-y-3">
            <h3 className="text-xs font-bold text-[#12172B] uppercase tracking-wider">Dataoverblik & Nøgletal</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-[#667085] block text-[11px]">KOT-nummer</span>
                <span className="font-mono-data font-bold text-[#12172B]">{kot}</span>
              </div>
              <div>
                <span className="text-[#667085] block text-[11px]">Adgangskvotient</span>
                <span className="font-mono-data font-bold text-[#12172B]">{kv}</span>
              </div>
              <div>
                <span className="text-[#667085] block text-[11px]">Institution</span>
                <span className="font-semibold text-[#12172B] truncate block">{inst}</span>
              </div>
              <div>
                <span className="text-[#667085] block text-[11px]">Dataopdatering</span>
                <span className="font-mono-data text-[#0B7A57] font-semibold">Optagelse {DATA_STATUS.catalogue.admissionsUpdatedLabel} · model {DATA_STATUS.scoring.updatedLabel}</span>
              </div>
            </div>
          </div>

          {!isArchived && history.points.length > 0 && (
            <section aria-labelledby="history-heading" className="bg-[#F7F8FA] p-5 rounded-xl border border-[#E7E9EF] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 id="history-heading" className="text-xs font-bold text-[#12172B] uppercase tracking-wider">
                    Udvikling i adgangskvotient (2019–2026)
                  </h3>
                  {history.deltaLabel && (
                    <p className="text-xs text-[#545D71] mt-1">{history.deltaLabel}</p>
                  )}
                </div>
                {history.standby2026 && (
                  <span className="inline-flex w-fit items-center rounded-full border border-[#D8DBE4] bg-white px-3 py-1 text-[11px] font-semibold text-[#12172B]">
                    Standby i 2026: {history.standby2026}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {history.points.map((pt) => {
                  const pct = pt.numeric !== null ? Math.min(100, Math.max(8, Math.round((pt.numeric / 12) * 100))) : 0;
                  return (
                    <div key={pt.year} className="rounded-lg border border-[#E7E9EF] bg-white p-3 space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-[#545D71]">
                        <span className="font-bold text-[#12172B]">{pt.year}</span>
                        <span>{pt.year === 2026 || pt.year === 2022 || pt.year === 2023 ? `KOT ${pt.year}` : "Historik"}</span>
                      </div>
                      <div className="font-mono-data text-base font-bold text-[#12172B]">{pt.label}</div>
                      {pt.numeric !== null ? (
                        <div className="h-1.5 w-full rounded-full bg-[#E7E9EF] overflow-hidden" aria-hidden="true">
                          <div
                            className={`h-full rounded-full ${pt.year === 2026 ? "bg-[#0F9D6E]" : "bg-[#2563EB]/70"}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      ) : (
                        <span className="block text-[10px] text-[#545D71]">Uden talgrænse</span>
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] leading-relaxed text-[#545D71]">
                2026-tallet stammer fra den officielle KOT-opgørelse (inkl. standby, hvis oplyst). Tidligere år (2019–2025) stammer fra officielle KOT-hovedtal og katalogets historiske arkiv. Historiske kvotienter er ikke en garanti for fremtidigt optag.
              </p>
            </section>
          )}

          {!isArchived && (
            <section aria-labelledby="uddannelseszoom-heading" className="bg-[#F7F8FA] p-5 rounded-xl border border-[#E7E9EF] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 id="uddannelseszoom-heading" className="text-xs font-bold text-[#12172B] uppercase tracking-wider">
                    Observerede registertal · Uddannelseszoom (UFM / DST)
                  </h3>
                  {uz && outcomeIsKandidat && uzKand && (
                    <p className="text-xs text-[#545D71] mt-1">
                      Frafald og studiehverdag gælder selve bacheloren. Da{" "}
                      {uzKand.overgang_pct !== null ? `${uzKand.overgang_pct}%` : "hovedparten"} fortsætter på{" "}
                      <strong className="text-[#12172B]">{uzKand.titel}</strong> ({uzKand.inst}), vises løn og ledighed for denne kandidatoverbygning.
                    </p>
                  )}
                </div>
                <span className="inline-flex w-fit items-center rounded-full border border-[#0F9D6E]/25 bg-[#E3F6EE] px-3 py-1 text-[11px] font-bold text-[#0B7A57]">
                  {uz ? "Observeret registerdata · juni 2026" : "Registerdata ikke opgjort"}
                </span>
              </div>

              {uz ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="rounded-lg border border-[#E7E9EF] bg-white p-3.5 space-y-1">
                      <span className="text-[11px] text-[#545D71] block">
                        Månedsløn, nyuddannet{outcomeIsKandidat ? " (efter kandidat)" : ""}
                      </span>
                      <span className="font-mono-data text-lg font-bold text-[#12172B] block">
                        {formatDkk(outcomePay)}
                      </span>
                      {outcomePayP25 !== null && outcomePayP75 !== null && (
                        <span className="text-[11px] text-[#545D71] block">
                          Spænd (25–75%): {outcomePayP25.toLocaleString("da-DK")}–{outcomePayP75.toLocaleString("da-DK")} kr.
                        </span>
                      )}
                      {outcomePay10 !== null && (
                        <span className="text-[11px] text-[#0B7A57] font-semibold block">
                          10 år efter: {formatDkk(outcomePay10)}
                        </span>
                      )}
                      {outcomePay !== null && outcomePay10 !== null && outcomePay10 > 0 && (
                        <div className="pt-2 space-y-1" aria-label={`Lønudvikling fra ${formatDkk(outcomePay)} til ${formatDkk(outcomePay10)}`}>
                          <div className="flex items-center gap-1.5 text-[10px] text-[#545D71]">
                            <span className="w-8 shrink-0">År 1</span>
                            <div className="h-1.5 flex-1 rounded-full bg-[#E7E9EF] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#2563EB]/75"
                                style={{ width: `${Math.min(100, Math.round((outcomePay / Math.max(outcomePay, outcomePay10)) * 100))}%` }}
                              />
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] text-[#0B7A57]">
                            <span className="w-8 shrink-0 font-semibold">År 10</span>
                            <div className="h-1.5 flex-1 rounded-full bg-[#E7E9EF] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#0F9D6E]"
                                style={{ width: `${Math.min(100, Math.round((outcomePay10 / Math.max(outcomePay, outcomePay10)) * 100))}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      )}
                      {(outcomePayPeriod || outcomePayN) && (
                        <span className="text-[10px] text-[#545D71] block">
                          {[outcomePayPeriod, outcomePayN ? `n=${outcomePayN}` : null].filter(Boolean).join(" · ")}
                        </span>
                      )}
                    </div>

                    <div className="rounded-lg border border-[#E7E9EF] bg-white p-3.5 space-y-1">
                      <span className="text-[11px] text-[#545D71] block">
                        Dimittendledighed{outcomeIsKandidat ? " (efter kandidat)" : ""}
                      </span>
                      <span className="font-mono-data text-lg font-bold text-[#12172B] block">
                        {formatPct(outcomeUnemp)}
                      </span>
                      {outcomeUnemp10 !== null && (
                        <span className="text-[11px] text-[#545D71] block">
                          Efter 10 år: {formatPct(outcomeUnemp10)}
                        </span>
                      )}
                      {(outcomeUnempPeriod || outcomeUnempN) && (
                        <span className="text-[10px] text-[#545D71] block">
                          {[outcomeUnempPeriod, outcomeUnempN ? `n=${outcomeUnempN}` : null].filter(Boolean).join(" · ")}
                        </span>
                      )}
                    </div>

                    <div className="rounded-lg border border-[#E7E9EF] bg-white p-3.5 space-y-1">
                      <span className="text-[11px] text-[#545D71] block">1.-års frafald</span>
                      <span className="font-mono-data text-lg font-bold text-[#12172B] block">
                        {formatPct(uz.afbrud_pct)}
                      </span>
                      {(uz.afbrud_periode || uz.afbrud_n) && (
                        <span className="text-[10px] text-[#545D71] block">
                          {[uz.afbrud_periode, uz.afbrud_n ? `n=${uz.afbrud_n}` : null].filter(Boolean).join(" · ")}
                        </span>
                      )}
                    </div>

                    <div className="rounded-lg border border-[#E7E9EF] bg-white p-3.5 space-y-1">
                      <span className="text-[11px] text-[#545D71] block">Studiehverdag &amp; praktik</span>
                      <span className="font-mono-data text-lg font-bold text-[#12172B] block">
                        {uz.praktik_pct !== null ? `${formatPct(uz.praktik_pct, 1)} praktik` : "Praktik ikke oplyst"}
                      </span>
                      {uz.tidsforbrug_timer !== null && (
                        <span className="text-[11px] text-[#545D71] block">
                          Studietid: {uz.tidsforbrug_timer.toLocaleString("da-DK", { maximumFractionDigits: 1 })} t/uge
                        </span>
                      )}
                      {uz.studiejob_pct !== null && (
                        <span className="text-[11px] text-[#545D71] block">
                          Studiejob i studietiden: {formatPct(uz.studiejob_pct)}
                        </span>
                      )}
                    </div>
                  </div>

                  {(outcomeBrancher.length > 0 || outcomeFoerstejob.length > 0 || uz.hyppigste_kandidater.length > 0 || uz.fagligmiljo_likert !== null) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {(outcomeBrancher.length > 0 || outcomeFoerstejob.length > 0 || uz.hyppigste_kandidater.length > 0) && (
                        <div className="rounded-lg border border-[#E7E9EF] bg-white p-4 space-y-3 text-xs">
                          {outcomeBrancher.length > 0 && (
                            <div>
                              <h4 className="font-bold text-[#12172B]">
                                Typiske brancher{outcomePrivatPct !== null ? ` (${outcomePrivatPct}% privat / ${100 - outcomePrivatPct}% offentlig)` : ""}
                              </h4>
                              <ul className="mt-1.5 space-y-1 text-[#545D71]">
                                {outcomeBrancher.map((b) => (
                                  <li key={b.navn} className="flex justify-between gap-2">
                                    <span>{b.navn}</span>
                                    <span className="font-mono-data font-semibold text-[#12172B]">{b.pct}%</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {outcomeFoerstejob.length > 0 && (
                            <div>
                              <h4 className="font-bold text-[#12172B]">Vejen til første job</h4>
                              <ul className="mt-1.5 space-y-1 text-[#545D71]">
                                {outcomeFoerstejob.map((item) => (
                                  <li key={item.vej} className="flex justify-between gap-2">
                                    <span>{item.vej}</span>
                                    <span className="font-mono-data font-semibold text-[#12172B]">{item.pct}%</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {uz.hyppigste_kandidater.length > 0 && (
                            <div>
                              <h4 className="font-bold text-[#12172B]">Hyppigste kandidatuddannelser</h4>
                              <ul className="mt-1.5 space-y-1 text-[#545D71]">
                                {uz.hyppigste_kandidater.map((item) => (
                                  <li key={item.navn} className="flex justify-between gap-2">
                                    <span>{item.navn}</span>
                                    <span className="font-mono-data font-semibold text-[#12172B]">{item.pct}%</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}

                      {(uz.fagligmiljo_likert !== null || uz.socialtmiljo_likert !== null || uz.tilpas_likert !== null || uz.ruster_til_job_likert !== null) && (
                        <div className="rounded-lg border border-[#E7E9EF] bg-white p-4 space-y-2 text-xs">
                          <h4 className="font-bold text-[#12172B]">Studietrivsel &amp; udbytte (Danmarks Studieundersøgelse)</h4>
                          <dl className="mt-2 grid grid-cols-2 gap-2.5 text-[#545D71]">
                            <div>
                              <dt className="text-[11px]">Fagligt miljø</dt>
                              <dd className="font-mono-data font-bold text-[#12172B]">{formatLikert(uz.fagligmiljo_likert)}</dd>
                            </div>
                            <div>
                              <dt className="text-[11px]">Socialt miljø</dt>
                              <dd className="font-mono-data font-bold text-[#12172B]">{formatLikert(uz.socialtmiljo_likert)}</dd>
                            </div>
                            <div>
                              <dt className="text-[11px]">Føler sig godt tilpas</dt>
                              <dd className="font-mono-data font-bold text-[#12172B]">{formatLikert(uz.tilpas_likert)}</dd>
                            </div>
                            <div>
                              <dt className="text-[11px]">Ruster til job</dt>
                              <dd className="font-mono-data font-bold text-[#12172B]">{formatLikert(uz.ruster_til_job_likert)}</dd>
                            </div>
                          </dl>
                          <p className="pt-1 text-[10px] text-[#545D71]">Skala fra 1 (lavest) til 5 (højest).</p>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <p className="text-[11px] leading-relaxed text-[#545D71]">
                      Kilde:{" "}
                      <a href="https://ufsn.dk/statistik/uddannelseszoom" target="_blank" rel="noreferrer" className="underline font-semibold">
                        Uddannelses- og Forskningsstyrelsen (Uddannelseszoom, juni 2026)
                      </a>
                      . Historiske registertal for tidligere årgange er ikke personlige garantier.
                    </p>
                    {uz.ug_url && (
                      <a
                        href={uz.ug_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#12172B] bg-white px-3.5 py-2 text-xs font-bold text-[#12172B] hover:bg-[#12172B] hover:text-white transition"
                      >
                        Se adgangskrav og opbygning på UG.dk ↗
                      </a>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#545D71]">
                  <p>
                    Registertal fra Uddannelseszoom er endnu ikke tilgængelige for dette udbud (fx nyt 2026-udbud eller manglende entydig nøgle).
                  </p>
                  <a
                    href="https://www.ug.dk"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8DBE4] bg-white px-3.5 py-2 text-xs font-bold text-[#12172B] hover:border-[#12172B] transition"
                  >
                    Slå adgangskrav op på UG.dk ↗
                  </a>
                </div>
              )}
            </section>
          )}

          {/* RAG Evidence & Method Explanation */}
          <div className="space-y-4 pt-4 border-t border-[#E7E9EF]">
            <h3 className="text-base font-bold text-[#12172B]">Sådan skal du læse tallene</h3>
            <p className="text-xs text-[#545D71] leading-relaxed">
              Kvote 1 ved optaget i 2026 for <strong className="text-[#12172B]">{title}</strong>: <strong className="text-[#12172B]">{kv}</strong>. Kilden anvendes kun ved match på KOT-nummer og navn. Oplysninger om ledige pladser er historiske; kontrollér aktuelle optagelsestal og adgangskrav hos uddannelsesstedet. {aiEligible ? `AI-perspektivet er et modelestimat i kategorien “${aiBand(robustScore)}”, afrundet til ca. ${roundedRobustScore}/100.` : "Der er ikke tilstrækkeligt grundlag for et programspecifikt AI-estimat."}
            </p>
            <ScoreDisclosure scores={enriched} />
            <EvidenceList evidence={withoutUnverifiedAdmissionsEvidence(prog.rag_evidence)} />

            {prog.skills_hierarchy && (
              <div className="bg-[#F7F8FA] p-4 rounded-xl border border-[#E7E9EF] space-y-2 text-xs">
                <h4 className="font-bold text-[#12172B]">Kompetence- og opgaveanalyse</h4>
                <p className="text-[#545D71] leading-relaxed">{prog.skills_hierarchy.learning_outcomes || prog.skills_hierarchy.tasks}</p>
                {prog.skills_hierarchy.skills && prog.skills_hierarchy.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {prog.skills_hierarchy.skills.map((skill, i) => (
                      <Link key={i} href={`/#valg?q=${encodeURIComponent(skill)}`} className="bg-[#FFFFFF] hover:border-[#12172B] border border-[#D8DBE4] px-2 py-0.5 rounded text-[11px] font-medium text-[#12172B] transition">
                        {skill} →
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Andre konkrete udbud af samme uddannelsesfamilie */}
          <div className="pt-6 border-t border-[#E7E9EF] space-y-4">
            <div>
              <h3 className="text-base font-bold text-[#12172B]">Samme uddannelse andre steder</h3>
              <p className="text-xs text-[#545D71]">Se, hvor du ellers kan læse uddannelsen.</p>
            </div>

            {relatedPrograms.length === 0 && <p className="text-sm text-[#545D71]">Vi har ikke andre steder at vise for denne uddannelse. Du kan finde andre muligheder i søgningen.</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {relatedPrograms
                .map(({ program: simProg, slug: simSlug }) => (
                  <Link
                    key={simSlug}
                    href={`/uddannelse/${simSlug}`}
                    className="p-3.5 bg-[#F7F8FA] hover:bg-[#FFFFFF] border border-[#E7E9EF] hover:border-[#12172B] rounded-xl transition card-shadow space-y-1 block group"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <h4 className="font-bold text-xs text-[#12172B] group-hover:text-[#2563EB] transition truncate">
                        {simProg.udbud_titel}
                      </h4>
                      <span className="text-[10px] font-mono-data font-semibold text-[#0B7A57] bg-[#E6F4ED] px-2 py-0.5 rounded-full shrink-0">KOT {simProg.kot_nr}</span>
                    </div>
                    <p className="text-[11px] text-[#545D71] truncate">{admission2026Institution(simProg)}</p>
                  </Link>
                ))}
            </div>
          </div>

          {programFaqs.length > 0 && (
            <section aria-labelledby="program-faq-heading" className="pt-6 border-t border-[#E7E9EF] space-y-3">
              <h3 id="program-faq-heading" className="text-base font-bold text-[#12172B]">Ofte stillede spørgsmål</h3>
              <div className="space-y-2.5">
                {programFaqs.map((item) => (
                  <details key={item.question} className="rounded-xl border border-[#E7E9EF] bg-[#F7F8FA] p-4">
                    <summary className="cursor-pointer list-none text-xs font-bold text-[#12172B] focus:outline-none focus:ring-2 focus:ring-[#2563EB] rounded">
                      {item.question}
                    </summary>
                    <p className="mt-2.5 text-xs leading-relaxed text-[#545D71]">{item.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          )}

          {/* Call to Action Button */}
          <div className="pt-6 border-t border-[#E7E9EF] text-center">
            <Link
              href={isArchived ? "/" : `/#valg?q=${encodeURIComponent(title)}`}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#12172B] hover:bg-[#1E293B] text-[#FFFFFF] font-bold rounded-xl text-xs transition card-shadow"
            >
              {isArchived ? "Udforsk andre uddannelser →" : "Find og sammenlign uddannelsen i søgeværktøjet →"}
            </Link>
          </div>
        </article>
      </main>
    </div>
  );
}
