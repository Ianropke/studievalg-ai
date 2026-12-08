import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { LIST_CONFIGS, getListData } from "@/lib/lists";
import { createProgramSlug } from "@/lib/slugUtils";
import { Header } from "@/components/Header";
import { getEnrichedScores } from "@/lib/domainScoring";
import { admission2026Institution, admission2026Label, admission2026Threshold, getAdmission2026 } from "@/lib/admissions2026";
import { ScoreDisclosure } from "@/components/ScoreDisclosure";
import { DATA_STATUS } from "@/lib/dataStatus";
import { BROWSE_COVERAGE } from "@/lib/browseCoverage";
import { roundAiScore } from "@/lib/aiPresentation";
import { extractProgramCity } from "@/lib/textUtils";
import { formatDkk, formatPct } from "@/lib/uddannelseszoom";

export async function generateStaticParams() {
  return Object.keys(LIST_CONFIGS).map((slug) => ({
    slug,
  }));
}

export default async function ListPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug === "top-10-hoejest-loennede-uddannelser") {
    redirect("/lister/hoejest-loen-efter-uddannelse");
  }
  if (slug === "top-10-laveste-ledighed") {
    redirect("/lister/lavest-ledighed-uddannelser");
  }
  if (slug === "top-20-bedste-samlede-match") {
    redirect("/evidens");
  }
  const listData = getListData(slug);

  if (!listData) {
    notFound();
  }

  const { config, items } = listData;

  // Schema.org Structured Data ItemList
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": config.title,
    "description": config.description,
    "numberOfItems": items.length,
    "itemListElement": items.map((item) => ({
      "@type": "ListItem",
      "position": item.rank,
      "name": item.program.udbud_titel,
      "url": `https://uddannelsesindsigt.com/uddannelse/${createProgramSlug(item.program)}`,
    })),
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
        "name": config.title,
        "item": `https://uddannelsesindsigt.com/lister/${slug}`
      }
    ]
  };

  const faqJsonLd = config.readerQuestions?.length
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: config.readerQuestions.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      }
    : null;

  const introBoxHeading = slug.includes("ai-")
    ? "MODELBASERET EVIDENS & METODE"
    : config.dataKind === "observed_register"
      ? "OBSERVEREDE REGISTERTAL (UFM / DST)"
      : "DATASTATUS & BEGRÆNSNINGER";

  const maxMetricValue = Math.max(
    1,
    ...items.map((item) => (Number.isFinite(item.numeric) ? item.numeric : 0)),
  );
  const allAdmittedCount = items.filter((item) => {
    const adm = getAdmission2026(item.program);
    return adm.kind === "matched" && /alle optaget/i.test(adm.record.kvote1_raw);
  }).length;
  const numericThresholds = items
    .map((item) => admission2026Threshold(getAdmission2026(item.program)))
    .filter((v): v is number => v !== null);
  const minThreshold = numericThresholds.length ? Math.min(...numericThresholds) : null;
  const maxThreshold = numericThresholds.length ? Math.max(...numericThresholds) : null;
  const topItem = items[0];
  const topShortName = topItem ? topItem.program.udbud_titel.split(",")[0] : "";
  const isAscendingBest = config.sortOrder === "asc" && config.dataKind === "observed_register";

  const kvoteSummaryValue =
    allAdmittedCount === items.length
      ? "Alle optaget"
      : slug === "hoejest-loen-med-lavt-snit"
        ? "Alle optaget / <= 7,0"
        : minThreshold !== null && maxThreshold !== null
          ? minThreshold === maxThreshold
            ? minThreshold.toLocaleString("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 })
            : `${minThreshold.toLocaleString("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} – ${maxThreshold.toLocaleString("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`
          : "Varierende optag";

  const kvoteSummarySub =
    allAdmittedCount > 0
      ? `${allAdmittedCount} af ${items.length} havde Alle optaget i 2026`
      : `${numericThresholds.length} af ${items.length} med numerisk kvotient`;

  const provenanceSummaryValue = slug.includes("ai-")
    ? `O*NET 31.0 · ${DATA_STATUS.scoring.methodologyVersion}`
    : config.dataKind === "observed_register"
      ? "UFM / DST · juni 2026"
      : "UFM KOT 2026";
  const provenanceSummarySub = slug.includes("ai-")
    ? `${BROWSE_COVERAGE.aiProgrammeCount} af ${BROWSE_COVERAGE.programmeCount} aktive udbud dækket`
    : config.dataKind === "observed_register"
      ? slug.includes("loen")
        ? "Observerede registertal (n >= 20)"
        : "Observerede registertal (n >= 30)"
      : `Aktive udbud: ${BROWSE_COVERAGE.programmeCount} i KOT 2026`;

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
      <main id="main-content" tabIndex={-1} className="max-w-5xl mx-auto px-6 py-10 space-y-8">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Brødkrummer" className="flex flex-wrap items-center gap-2 text-xs text-[#545D71]">
          <Link href="/" className="hover:underline">Forside</Link>
          <span>/</span>
          <span className="font-medium text-[#12172B]">Toplister</span>
          <span>/</span>
          <span className="font-medium text-[#12172B]">{config.title}</span>
        </nav>

        {/* Title & Badge */}
        <header className="space-y-3 border-b border-[#E2E8F0] pb-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className={slug.includes("ai-") || config.dataKind === "observed_register" ? "inline-flex items-center gap-1.5 bg-[#E7F7F1] text-[#065F43] text-[11px] font-bold px-3 py-1 rounded-full border border-[#0F9D6E]/25" : "inline-flex items-center gap-1.5 bg-[#F1F3F7] text-[#4A5268] text-[11px] font-bold px-3 py-1 rounded-full border border-[#CBD5E1]"}>
              <span className="w-1.5 h-1.5 rounded-full bg-[#0F9D6E]" aria-hidden="true"></span>
              <span>{config.badge}</span>
            </span>
            <span className="text-[11px] font-mono-data text-[#4A5268]">
              Optagelsesdata: <strong className="text-[#12172B]">{DATA_STATUS.catalogue.admissionsUpdatedLabel}</strong> · model: <strong className="text-[#12172B]">{DATA_STATUS.scoring.updatedLabel}</strong>
            </span>
          </div>

          <h1 className="text-3xl lg:text-4xl font-bold text-[#12172B] tracking-tight font-display">
            {config.title}
          </h1>

          <p className="text-sm sm:text-base text-[#4A5268] leading-relaxed max-w-3xl">
            {config.description}
          </p>
        </header>

        {/* 3-Column Summary Highlight Banner (Stitch Scandinavian Editorial) */}
        {topItem && (
          <section aria-label="Nøgletal for listen" className="grid grid-cols-1 md:grid-cols-3 rounded-2xl border border-[#E2E8F0] bg-white card-shadow overflow-hidden divide-y md:divide-y-0 md:divide-x divide-[#E2E8F0]">
            <div className="p-5 space-y-1">
              <span className="text-[11px] font-semibold text-[#4A5268] block">Top på listen ({config.metricLabel})</span>
              <span className="text-2xl font-bold font-mono-data text-[#1D4ED8] block">{topItem.valueDisplay}</span>
              <span className="text-xs text-[#4A5268] block">{topShortName} · {admission2026Institution(topItem.program)}</span>
            </div>
            <div className="p-5 space-y-1">
              <span className="text-[11px] font-semibold text-[#4A5268] block">Adgangskrav (Kvote 1 · 2026)</span>
              <span className="text-2xl font-bold font-mono-data text-[#065F43] block">{kvoteSummaryValue}</span>
              <span className="text-xs text-[#4A5268] block">{kvoteSummarySub}</span>
            </div>
            <div className="p-5 space-y-1">
              <span className="text-[11px] font-semibold text-[#4A5268] block">Datagrundlag</span>
              <span className="text-2xl font-bold font-mono-data text-[#12172B] block">{provenanceSummaryValue}</span>
              <span className="text-xs text-[#4A5268] block">{provenanceSummarySub}</span>
            </div>
          </section>
        )}

        {/* Hedge Intro Box */}
        <div className="bg-[#EEF4FF] border border-[#2563EB]/20 p-5 rounded-xl space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#163B8C]">
            <span className="w-2 h-2 rounded-full bg-[#2563EB]"></span>
            <span>{introBoxHeading}</span>
          </div>
          <p className="text-xs text-[#12172B] leading-relaxed">
            {config.introHedge}
          </p>
          {slug.includes("ai-") && (
            <p className="pt-2 text-xs font-semibold text-[#163B8C]" data-testid="ai-list-coverage">
              Dækning: {BROWSE_COVERAGE.aiProgrammeCount.toLocaleString("da-DK")} af {BROWSE_COVERAGE.programmeCount.toLocaleString("da-DK")} aktive 2026-udbud. Uddannelser uden O*NET 31.0-programkobling indgår ikke i rangeringen.
            </p>
          )}
        </div>

        {/* 2-Column Editorial Card Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map(({ program, rank, valueDisplay, numeric, secondaryLabel, details }) => {
            const progSlug = createProgramSlug(program);
            const inst = admission2026Institution(program);
            const city = extractProgramCity(program.udbud_titel);
            const admission = getAdmission2026(program);
            const kv = admission2026Label(admission);
            const isAllAdmitted = admission.kind === "matched" && /alle optaget/i.test(admission.record.kvote1_raw);
            const isNumericKv = admission2026Threshold(admission) !== null;
            const scoreDetails = getEnrichedScores(program.udbud_titel, program.scores);
            const rob = scoreDetails.ai_resilience;

            const barPct = isAscendingBest
              ? Math.max(12, Math.min(100, Math.round(100 - Math.min(numeric, 100) * 5)))
              : Math.max(10, Math.min(100, Math.round((numeric / maxMetricValue) * 100)));

            const barColorClass =
              slug === "hoejest-frafald-uddannelser"
                ? "bg-[#B45309]"
                : isAscendingBest || slug.includes("ai-robuste")
                  ? "bg-[#0F9D6E]"
                  : "bg-[#2563EB]";

            return (
              <article
                key={progSlug}
                className="bg-white border border-[#E2E8F0] hover:border-[#2563EB]/45 rounded-2xl p-5 card-shadow transition flex flex-col justify-between gap-4 group"
              >
                <div className="space-y-3">
                  {/* Card Meta Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`px-2 py-0.5 rounded font-mono-data text-xs font-bold shrink-0 ${
                          rank <= 3
                            ? "bg-[#12172B] text-white"
                            : "bg-[#F1F3F7] text-[#12172B] border border-[#E2E8F0]"
                        }`}
                      >
                        #{rank}
                      </span>
                      <span className="text-xs text-[#4A5268] truncate">
                        <strong className="font-semibold text-[#12172B]">{inst}</strong>
                        {city ? ` · ${city}` : ""}
                      </span>
                    </div>
                    <span className="font-mono-data text-[11px] text-[#4A5268] shrink-0">
                      KOT {program.kot_nr || "–"}
                    </span>
                  </div>

                  {/* Title */}
                  <Link
                    href={`/uddannelse/${progSlug}`}
                    className="font-bold text-base sm:text-lg leading-snug text-[#12172B] group-hover:text-[#1D4ED8] transition font-display block"
                  >
                    {program.udbud_titel}
                  </Link>

                  {/* Separated Epistemic / Admission Badges */}
                  <div className="flex flex-wrap gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        isAllAdmitted
                          ? "bg-[#E7F7F1] text-[#065F43] border border-[#0F9D6E]/25"
                          : isNumericKv
                            ? "bg-[#EEF4FF] text-[#163B8C] border border-[#2563EB]/20"
                            : "bg-[#F1F3F7] text-[#4A5268] border border-[#E2E8F0]"
                      }`}
                    >
                      {isAllAdmitted && <span className="w-1.5 h-1.5 rounded-full bg-[#0F9D6E]" aria-hidden="true"></span>}
                      <span>Kvote 1 (2026): {kv}</span>
                    </span>

                    {details?.outcomeIsKandidat && details.kandidatTitle && (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#F1F3F7] text-[#4A5268] border border-[#E2E8F0] text-[11px] font-medium">
                        Uddannelseszoom (via kandidat): {details.kandidatTitle}
                      </span>
                    )}

                    {slug.includes("ai-") && (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#E7F7F1] text-[#065F43] border border-[#0F9D6E]/25 text-[11px] font-semibold">
                        AI-modelestimat: ca. {roundAiScore(rob)}/100
                      </span>
                    )}
                  </div>

                  {slug.includes("ai-") && <ScoreDisclosure scores={scoreDetails} compact />}
                </div>

                <div className="space-y-3">
                  {/* Metric Box with Proportional Indicator Bar */}
                  <div className="bg-[#F1F3F7] rounded-xl p-3.5 space-y-2 border border-[#E2E8F0]/70">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#4A5268]">{config.metricLabel}</span>
                      <span className="text-xl font-bold font-mono-data text-[#12172B]">{valueDisplay}</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#E2E8F0] overflow-hidden" aria-hidden="true">
                      <div className={`h-full rounded-full ${barColorClass}`} style={{ width: `${barPct}%` }} />
                    </div>
                    {details ? (
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 font-mono-data text-[11px] text-[#4A5268]">
                        {details.pay10Aar !== null && details.pay10Aar !== undefined ? (
                          <span>Efter 10 år: {formatDkk(details.pay10Aar)}</span>
                        ) : details.payNyudd !== null && details.payNyudd !== undefined && slug !== "hoejest-loen-efter-uddannelse" && slug !== "hoejest-loen-med-lavt-snit" ? (
                          <span>Startløn: {formatDkk(details.payNyudd)}</span>
                        ) : (
                          <span>UFM Uddannelseszoom</span>
                        )}
                        {details.unempNyuddPct !== null && details.unempNyuddPct !== undefined && slug !== "lavest-ledighed-uddannelser" ? (
                          <span>Ledighed: {formatPct(details.unempNyuddPct)}</span>
                        ) : details.cohortN ? (
                          <span>Datagrundlag: n={details.cohortN.toLocaleString("da-DK")}</span>
                        ) : null}
                      </div>
                    ) : secondaryLabel ? (
                      <p className="font-mono-data text-[11px] text-[#4A5268]">{secondaryLabel}</p>
                    ) : null}
                  </div>

                  {/* Card Footer Actions */}
                  <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                    <Link
                      href={`/sammenlign#valg?a=${program.kot_nr || progSlug}`}
                      className="inline-flex min-h-11 items-center gap-1.5 px-3 rounded-lg bg-[#F7F8FA] hover:bg-[#EEF4FF] border border-[#E2E8F0] text-[#12172B] hover:text-[#1D4ED8] text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    >
                      <span>⚖️</span>
                      <span>Sammenlign</span>
                    </Link>
                    <Link
                      href={`/uddannelse/${progSlug}`}
                      className="inline-flex min-h-11 items-center px-3.5 rounded-lg bg-[#12172B] hover:bg-[#1E293B] text-white text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-2"
                    >
                      Se profil →
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <section className="rounded-xl border border-[#D8DBE4] bg-[#FFFFFF] p-6 space-y-4 card-shadow">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#0B7A57]">Brug listen som startpunkt</p>
            <h2 className="mt-1 text-lg font-bold font-display">Sådan får du et mere personligt resultat</h2>
            <p className="mt-2 text-xs leading-relaxed text-[#545D71]">
              En topliste bruger samme sortering for alle. I søgeværktøjet kan du undersøge samtlige uddannelser ud fra dit gennemsnit og uddannelsessted og selv vælge, om AI-modelestimater skal indgå.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <Link href="/" className="rounded-lg border border-[#E7E9EF] bg-[#F7F8FA] p-4 font-semibold hover:bg-[#EFF6FF] hover:border-[#2563EB]/30 transition">
              Find dit personlige match →
            </Link>
            <Link href="/guides" className="rounded-lg border border-[#E7E9EF] bg-[#F7F8FA] p-4 font-semibold hover:bg-[#EFF6FF] hover:border-[#2563EB]/30 transition">
              Læs guides til studievalg →
            </Link>
            <Link href="/evidens" className="rounded-lg border border-[#E7E9EF] bg-[#F7F8FA] p-4 font-semibold hover:bg-[#EFF6FF] hover:border-[#2563EB]/30 transition">
              Kontrollér metode og datakvalitet →
            </Link>
          </div>
        </section>

        {config.readerQuestions && (
          <section aria-labelledby="list-faq-heading" className="space-y-4">
            <h2 id="list-faq-heading" className="text-lg font-bold font-display">Spørgsmål om listen</h2>
            <div className="space-y-3">
              {config.readerQuestions.map((item) => (
                <details key={item.question} className="rounded-xl border border-[#E7E9EF] bg-[#FFFFFF] p-5">
                  <summary className="cursor-pointer list-none text-sm font-bold text-[#12172B] focus:outline-none focus:ring-2 focus:ring-[#2563EB] rounded">
                    {item.question}
                  </summary>
                  <p className="mt-3 text-xs leading-relaxed text-[#545D71]">{item.answer}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        {/* Bottom Navigation for Other Lists */}
        <div className="bg-[#FFFFFF] border border-[#E7E9EF] rounded-xl p-6 space-y-4 card-shadow">
          <h3 className="font-bold text-sm text-[#12172B]">Udforsk Andre Statistiske Toplister</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {Object.values(LIST_CONFIGS)
              .filter((c) => c.slug !== slug)
              .map((c) => (
                <Link
                  key={c.slug}
                  href={`/lister/${c.slug}`}
                  className="p-3 bg-[#F7F8FA] hover:bg-[#EFF6FF] border border-[#E7E9EF] hover:border-[#2563EB]/30 rounded-lg font-semibold text-[#12172B] hover:text-[#2563EB] transition flex items-center justify-between"
                >
                  <span>{c.title}</span>
                  <span className="text-[#667085]">→</span>
                </Link>
              ))}
          </div>
        </div>

        {/* Method & Evidence Link */}
        <div className="text-center pt-4">
          <Link href="/evidens" className="text-xs font-semibold text-[#2563EB] hover:underline">
            Læs mere om vores datagrundlag, PEFF-metode og transparens på Evidens-siden →
          </Link>
        </div>
      </main>
    </div>
  );
}
