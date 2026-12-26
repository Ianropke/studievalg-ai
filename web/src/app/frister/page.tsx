import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { ADMISSIONS_MILESTONES, getNextAdmissionsDeadline } from "@/lib/admissionsTimeline";
import { DEFAULT_SOCIAL_IMAGE } from "@/lib/siteMetadata";

export const metadata: Metadata = {
  title: "Vigtige frister: Kvote 1 og Kvote 2 | Uddannelsesindsigt",
  description:
    "Overblik over årets vigtige ansøgningsfrister til videregående uddannelser i Danmark: Åbent hus, Kvote 2 (15. marts), Kvote 1 (5. juli) og svar 28. juli.",
  alternates: {
    canonical: "https://uddannelsesindsigt.com/frister",
  },
  openGraph: {
    title: "Vigtige frister for optagelse i Danmark",
    description: "Kvote 2-frist 15. marts, Kvote 1-frist 5. juli og svar på optagelse 28. juli.",
    url: "https://uddannelsesindsigt.com/frister",
    siteName: "Uddannelsesindsigt",
    locale: "da_DK",
    type: "website",
    images: [DEFAULT_SOCIAL_IMAGE],
  },
};

export default function FristerPage() {
  const next = getNextAdmissionsDeadline();

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#12172B] antialiased">
      <Header />
      <main id="main-content" tabIndex={-1} className="max-w-4xl mx-auto px-6 py-10 space-y-8">
        <nav aria-label="Brødkrummer" className="flex items-center gap-2 text-xs text-[#545D71]">
          <Link href="/" className="hover:underline">Forside</Link>
          <span>/</span>
          <span className="font-medium text-[#12172B]">Frister</span>
        </nav>

        <header className="space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF4FF] border border-[#2563EB]/20 px-3 py-1 text-xs font-semibold text-[#163B8C] font-mono-data">
            Næste milepæl: {next.milestone.shortTitle} · {next.milestone.dateLabel}
            {!next.isToday ? ` (om ${next.daysUntil} dage)` : " (i dag)"}
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#12172B]">
            Vigtige frister for dit studievalg
          </h1>
          <p className="text-sm text-[#545D71] max-w-2xl leading-relaxed">
            De faste årlige datoer for optagelsen på danske videregående uddannelser. Kontrollér altid eventuelle særfrister direkte på Optagelse.dk og uddannelsesstedet.
          </p>
        </header>

        <section aria-label="Årets milepæle" className="space-y-3">
          {ADMISSIONS_MILESTONES.map((item) => {
            const isNext = item.id === next.milestone.id;
            return (
              <article
                key={item.id}
                className={`rounded-2xl border p-5 sm:p-6 card-shadow flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                  isNext ? "border-[#2563EB] bg-white" : "border-[#E2E8F0] bg-white"
                }`}
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-data text-xs font-bold text-[#1D4ED8] bg-[#EEF4FF] px-2.5 py-0.5 rounded-full">
                      {item.dateLabel}
                    </span>
                    {isNext && (
                      <span className="text-[11px] font-bold text-[#0B7A57] bg-[#E3F6EE] px-2.5 py-0.5 rounded-full">
                        Næste frist
                      </span>
                    )}
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#12172B]">{item.title}</h2>
                  <p className="text-xs sm:text-sm text-[#4A5268] leading-relaxed">{item.description}</p>
                </div>
                {item.officialUrl && (
                  <a
                    href={item.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 shrink-0 items-center rounded-xl border border-[#D8DBE4] bg-[#F7F8FA] px-3.5 text-xs font-semibold text-[#12172B] hover:border-[#2563EB] hover:text-[#1D4ED8] transition"
                  >
                    Officiel kilde ↗
                  </a>
                )}
              </article>
            );
          })}
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-2 card-shadow">
            <h2 className="font-display text-base font-bold text-[#12172B]">Skal du søge Kvote 2?</h2>
            <p className="text-xs text-[#545D71] leading-relaxed">
              Relevant hvis dit snit ligger under den historiske kvotient, eller hvis du har erhvervserfaring, udlandsophold eller motiveret ansøgning, der tæller med.
            </p>
            <Link href="/snit/alle-optaget" className="inline-block pt-1 text-xs font-bold text-[#1D4ED8] hover:underline">
              Se uddannelser med Alle optaget →
            </Link>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-2 card-shadow">
            <h2 className="font-display text-base font-bold text-[#12172B]">Brug for et udgangspunkt?</h2>
            <p className="text-xs text-[#545D71] leading-relaxed">
              Tag vores 30-sekunders retningsquiz og få 4 konkrete uddannelser fra optaget i 2026 at undersøge nærmere.
            </p>
            <Link href="/retning" className="inline-block pt-1 text-xs font-bold text-[#1D4ED8] hover:underline">
              Tag retningsquizzen →
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
