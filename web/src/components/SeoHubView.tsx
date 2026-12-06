import React from "react";
import Link from "next/link";
import { Header } from "@/components/Header";
import { DATA_STATUS } from "@/lib/dataStatus";
import type { HubKind, HubPageData } from "@/lib/seoHubs";
import { formatDkk, formatPct } from "@/lib/uddannelseszoom";

const KIND_LABELS: Record<HubKind, string> = {
  snit: "Efter snit",
  universitet: "Universiteter",
  by: "Studiebyer",
  fag: "Fagområder",
};

const formatNum = (value: number) =>
  value.toLocaleString("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function SeoHubView({ data }: { data: HubPageData }) {
  const { config, items, stats, faqs, siblingHubs } = data;
  const pageUrl = `https://uddannelsesindsigt.com/${config.kind}/${config.slug}`;
  const kindLabel = KIND_LABELS[config.kind];

  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: config.h1,
    description: config.description,
    numberOfItems: items.length,
    itemListElement: items.slice(0, 50).map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.cleanTitle,
      url: `https://uddannelsesindsigt.com/uddannelse/${item.slug}`,
    })),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Forside", item: "https://uddannelsesindsigt.com" },
      { "@type": "ListItem", position: 2, name: kindLabel, item: "https://uddannelsesindsigt.com" },
      { "@type": "ListItem", position: 3, name: config.shortLabel, item: pageUrl },
    ],
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };

  const topCompareSlugs = items.slice(0, 3).map((item) => item.kotNr);
  const compareParams = new URLSearchParams();
  topCompareSlugs.forEach((kot, index) => compareParams.set(["a", "b", "c"][index], kot));
  const compareHref = `/sammenlign#valg?${compareParams.toString()}`;

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#12172B] antialiased">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <Header />

      <main id="main-content" tabIndex={-1} className="max-w-5xl mx-auto px-6 py-10 space-y-8">
        <nav aria-label="Brødkrummer" className="flex flex-wrap items-center gap-2 text-xs text-[#545D71]">
          <Link href="/" className="hover:underline">Forside</Link>
          <span>/</span>
          <span>{kindLabel}</span>
          <span>/</span>
          <span className="font-medium text-[#12172B]">{config.shortLabel}</span>
        </nav>

        <header className="space-y-4 border-b border-[#E7E9EF] pb-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex rounded-full border border-[#0F9D6E]/25 bg-[#E3F6EE] px-3 py-1 text-[11px] font-bold text-[#0B7A57]">
              {config.badge}
            </span>
            <span className="text-[11px] text-[#545D71]">
              Kilde: {DATA_STATUS.catalogue.admissionsUpdatedLabel}
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#12172B] font-display">
            {config.h1}
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-[#545D71]">{config.intro}</p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href={config.searchHref}
              className="inline-flex min-h-11 items-center rounded-xl bg-[#12172B] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1E293B] transition focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-2"
            >
              {config.searchLabel} →
            </Link>
            {topCompareSlugs.length >= 2 && (
              <Link
                href={compareHref}
                className="inline-flex min-h-11 items-center rounded-xl border border-[#D8DBE4] bg-white px-4 py-2.5 text-xs font-bold text-[#12172B] hover:border-[#12172B] transition focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-2"
              >
                Sammenlign top {topCompareSlugs.length} side om side
              </Link>
            )}
          </div>
        </header>

        <section aria-label="Nøgletal for oversigten" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-[#E7E9EF] bg-white p-4 card-shadow">
            <span className="text-[11px] text-[#545D71] block">Aktive 2026-udbud</span>
            <span className="mt-1 block font-mono-data text-2xl font-bold text-[#12172B]">{stats.total}</span>
          </div>
          <div className="rounded-xl border border-[#E7E9EF] bg-white p-4 card-shadow">
            <span className="text-[11px] text-[#545D71] block">Med talkvotient</span>
            <span className="mt-1 block font-mono-data text-2xl font-bold text-[#12172B]">{stats.withThreshold}</span>
          </div>
          <div className="rounded-xl border border-[#E7E9EF] bg-white p-4 card-shadow">
            <span className="text-[11px] text-[#545D71] block">Alle optaget</span>
            <span className="mt-1 block font-mono-data text-2xl font-bold text-[#0B7A57]">{stats.allAdmitted}</span>
          </div>
          <div className="rounded-xl border border-[#E7E9EF] bg-white p-4 card-shadow">
            <span className="text-[11px] text-[#545D71] block">Kvotient-spænd (2026)</span>
            <span className="mt-1 block font-mono-data text-lg font-bold text-[#12172B]">
              {stats.lowestThreshold !== null && stats.highestThreshold !== null
                ? stats.lowestThreshold === stats.highestThreshold
                  ? formatNum(stats.lowestThreshold)
                  : `${formatNum(stats.lowestThreshold)} – ${formatNum(stats.highestThreshold)}`
                : "Ingen talgrænse"}
            </span>
          </div>
        </section>

        <section aria-labelledby="hub-table-heading" className="rounded-2xl border border-[#E7E9EF] bg-white card-shadow overflow-hidden">
          <div className="p-5 border-b border-[#E7E9EF] bg-[#F7F8FA] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 id="hub-table-heading" className="text-base font-bold text-[#12172B] font-display">
              Uddannelser i oversigten ({items.length})
            </h2>
            <span className="text-[11px] text-[#545D71]">
              KOT 2026 + Uddannelseszoom (UFM/DST) · klik for 2019–2026 historik
            </span>
          </div>
          <div className="divide-y divide-[#E7E9EF]">
            {items.map((item) => (
              <div
                key={item.slug}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F7F8FA]/70 transition"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#545D71]">
                    <span className="font-semibold text-[#1D4ED8]">{item.institution}</span>
                    {item.city && <span>• {item.city}</span>}
                    <span>•</span>
                    <span className="font-mono-data">KOT {item.kotNr}</span>
                  </div>
                  <Link
                    href={`/uddannelse/${item.slug}`}
                    className="block text-sm sm:text-base font-bold text-[#12172B] hover:text-[#1D4ED8] transition font-display"
                  >
                    {item.cleanTitle}
                  </Link>
                  {(item.payNyudd !== null || item.unempNyuddPct !== null || item.afbrudPct !== null) && (
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#545D71] pt-0.5">
                      {item.payNyudd !== null && (
                        <span>
                          Startløn:{" "}
                          <strong className="font-mono-data text-[#12172B]">
                            {formatDkk(item.payNyudd)}
                          </strong>
                          {item.outcomeIsKandidat ? " (kand.)" : ""}
                        </span>
                      )}
                      {item.unempNyuddPct !== null && (
                        <span>
                          Ledighed:{" "}
                          <strong className="font-mono-data text-[#12172B]">
                            {formatPct(item.unempNyuddPct)}
                          </strong>
                        </span>
                      )}
                      {item.afbrudPct !== null && (
                        <span>
                          1.-års frafald:{" "}
                          <strong className="font-mono-data text-[#12172B]">
                            {formatPct(item.afbrudPct)}
                          </strong>
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <div className="text-left sm:text-right">
                    <span className="block text-[10px] text-[#545D71]">Kvote 1 (2026)</span>
                    <span className="font-mono-data text-base font-bold text-[#12172B]">{item.kvLabel}</span>
                    {item.standbyRaw && (
                      <span className="block text-[10px] text-[#545D71]">Standby: {item.standbyRaw}</span>
                    )}
                  </div>
                  <Link
                    href={`/uddannelse/${item.slug}`}
                    className="inline-flex min-h-11 items-center rounded-lg border border-[#D8DBE4] bg-white px-3 text-xs font-bold text-[#12172B] hover:border-[#12172B] transition"
                  >
                    Se detaljer →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="hub-faq-heading" className="space-y-3">
          <h2 id="hub-faq-heading" className="text-xl font-bold font-display text-[#12172B]">
            Ofte stillede spørgsmål
          </h2>
          <div className="space-y-2.5">
            {faqs.map((item) => (
              <details key={item.question} className="rounded-xl border border-[#E7E9EF] bg-white p-5 card-shadow">
                <summary className="cursor-pointer list-none text-sm font-bold text-[#12172B] focus:outline-none focus:ring-2 focus:ring-[#2563EB] rounded">
                  {item.question}
                </summary>
                <p className="mt-2.5 text-xs leading-relaxed text-[#545D71]">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>

        {siblingHubs.length > 0 && (
          <section aria-labelledby="sibling-hubs-heading" className="rounded-2xl border border-[#E7E9EF] bg-white p-6 card-shadow space-y-3">
            <h2 id="sibling-hubs-heading" className="text-base font-bold font-display text-[#12172B]">
              Se også andre oversigter ({kindLabel.toLowerCase()})
            </h2>
            <div className="flex flex-wrap gap-2">
              {siblingHubs.map((hub) => (
                <Link
                  key={hub.href}
                  href={hub.href}
                  className="inline-flex min-h-11 items-center rounded-full border border-[#D8DBE4] bg-[#F7F8FA] px-4 text-xs font-semibold text-[#12172B] hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] transition"
                >
                  {hub.shortLabel}
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
