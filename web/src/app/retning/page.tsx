import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { DirectionQuizClient } from "@/components/DirectionQuizClient";
import { getCompactActivePrograms } from "@/lib/chartData";
import { DEFAULT_SOCIAL_IMAGE } from "@/lib/siteMetadata";

export const metadata: Metadata = {
  title: "Find din retning på 30 sek. | Uddannelsesindsigt",
  description:
    "Svar på 4 korte spørgsmål og få konkrete uddannelsesforslag baseret på KOT 2026 og observerede registertal fra UFM Uddannelseszoom.",
  alternates: {
    canonical: "https://uddannelsesindsigt.com/retning",
  },
  openGraph: {
    title: "Find din retning på 30 sekunder",
    description:
      "4 hurtige spørgsmål → konkrete uddannelsesforslag fra KOT 2026 og Uddannelseszoom. Ingen konto.",
    url: "https://uddannelsesindsigt.com/retning",
    siteName: "Uddannelsesindsigt",
    locale: "da_DK",
    type: "website",
    images: [DEFAULT_SOCIAL_IMAGE],
  },
};

export default function RetningPage() {
  const records = getCompactActivePrograms();

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#12172B] antialiased">
      <Header />
      <main id="main-content" tabIndex={-1} className="max-w-4xl mx-auto px-6 py-10 space-y-6">
        <nav aria-label="Brødkrummer" className="flex items-center gap-2 text-xs text-[#545D71]">
          <Link href="/" className="hover:underline">Forside</Link>
          <span>/</span>
          <span className="font-medium text-[#12172B]">Find min retning</span>
        </nav>

        <header className="space-y-2 max-w-2xl">
          <span className="inline-flex rounded-full bg-[#E3F6EE] border border-[#0F9D6E]/25 px-3 py-1 text-[11px] font-semibold text-[#0B7A57]">
            30 sekunder · ingen konto
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#12172B]">
            Find din retning
          </h1>
          <p className="text-sm text-[#545D71] leading-relaxed">
            Ikke sikker på, hvad du vil læse? Vælg område, geografi og hvad der betyder mest — så finder vi 4 konkrete uddannelser fra optaget i 2026, du kan udforske.
          </p>
        </header>

        <DirectionQuizClient records={records} />
      </main>
    </div>
  );
}
