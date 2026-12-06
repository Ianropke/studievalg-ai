import React, { Suspense } from "react";
import Link from "next/link";
import { Header } from "@/components/Header";
import { CompareClient } from "@/components/CompareClient";

const POPULAR_COMPARISONS = [
  {
    title: "Medicin (KU) vs. Odontologi (KU)",
    description: "Sammenlign Kvote 1-kvotienter i 2026, kompetencer og opgaveprofil for læge og tandlæge.",
    href: "/sammenlign#valg?a=10110&b=10120",
  },
  {
    title: "Psykologi (KU) vs. Psykologi (AU)",
    description: "Se forskellen på adgangskvotient og studiesteder mellem Københavns Universitet og Aarhus Universitet.",
    href: "/sammenlign#valg?a=10368&b=22420",
  },
  {
    title: "Psykologi (AU) vs. Psykologi (SDU)",
    description: "Sammenlign adgangstal og studiested mellem Aarhus og Odense.",
    href: "/sammenlign#valg?a=22420&b=17200",
  },
  {
    title: "Jura (AU) vs. Jura (SDU)",
    description: "Overblik over jura på Aarhus Universitet og Syddansk Universitet med dit eget snit.",
    href: "/sammenlign#valg?a=22415&b=17410",
  },
  {
    title: "Datalogi (AU) vs. Datalogi (AAU)",
    description: "Sammenlign datalogi i Aarhus og Aalborg på optagelsesdata og valgfrit AI-perspektiv.",
    href: "/sammenlign#valg?a=22115&b=25306",
  },
  {
    title: "Medicin (KU) vs. Medicin (AAU)",
    description: "Sammenlign medicinuddannelsen i København og Aalborg side om side.",
    href: "/sammenlign#valg?a=10110&b=25320",
  },
] as const;

export default function SammenlignPage() {
  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#12172B] antialiased">
      <Header />
      <main id="main-content" tabIndex={-1} className="max-w-5xl mx-auto px-6 py-10 space-y-8">
        <div className="space-y-3 border-b border-[#E7E9EF] pb-6">
          <nav aria-label="Brødkrummer" className="flex items-center gap-2 text-xs text-[#545D71]">
            <Link href="/" className="hover:underline">
              Forside
            </Link>
            <span>/</span>
            <span className="font-medium text-[#12172B]">Sammenlign</span>
          </nav>
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-[#12172B] tracking-tight font-display">
              Sammenlign uddannelser side om side
            </h1>
            <p className="text-xs text-[#545D71] pt-1 max-w-3xl leading-relaxed">
              Sammenlign op til tre danske videregående uddannelser på Kvote 1-adgangskvotient fra 2026, studiested,
              kernekompetencer og et tydeligt markeret, valgfrit AI-perspektiv. Indtast dit eget snit for at se, hvor
              du ligger i forhold til optaget i 2026.
            </p>
          </div>
        </div>

        <Suspense
          fallback={
            <div className="rounded-2xl border border-[#E7E9EF] bg-white p-8 text-xs text-[#545D71]">
              Henter sammenligningsværktøj...
            </div>
          }
        >
          <CompareClient />
        </Suspense>

        <section aria-labelledby="popular-comparisons-heading" className="rounded-2xl border border-[#E7E9EF] bg-white p-6 card-shadow space-y-4">
          <div>
            <h2 id="popular-comparisons-heading" className="text-lg font-bold text-[#12172B] font-display">
              Populære sammenligninger
            </h2>
            <p className="mt-1 text-xs text-[#545D71]">
              Åbn en af de mest brugte sammenligninger direkte, og justér derefter selv fag og karaktergennemsnit.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {POPULAR_COMPARISONS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-xl border border-[#E7E9EF] bg-[#F7F8FA] p-4 hover:bg-[#EFF6FF] hover:border-[#2563EB]/30 transition block"
              >
                <span className="block text-xs font-bold text-[#12172B]">{item.title}</span>
                <span className="mt-1 block text-[11px] leading-relaxed text-[#545D71]">{item.description}</span>
                <span className="mt-2.5 block text-[11px] font-bold text-[#1D4ED8]">Åbn sammenligning →</span>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
