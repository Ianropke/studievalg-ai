import Link from "next/link";
import { DATA_STATUS } from "@/lib/dataStatus";

export function Footer() {
  return (
    <footer className="border-t border-[#E7E9EF] bg-[#FFFFFF] mt-16 text-[#545D71] text-xs">
      <div className="max-w-5xl mx-auto px-6 py-12 space-y-10">
        
        {/* Top Grid: About + Legal + Transparens */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Column 1 & 2: Om Uddannelsesindsigt & Forbehold */}
          <div className="space-y-3 md:col-span-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-[#12172B] text-[#FFFFFF] flex items-center justify-center font-bold text-xs font-display">
                U
              </span>
              <span className="font-bold text-sm text-[#12172B] font-display">Uddannelsesindsigt</span>
            </div>
            <p className="leading-relaxed">
              Uddannelsesindsigt hjælper dig med at vælge uddannelse — helt uafhængigt og uden reklamer. Du kan udforske uddannelsestilbud fra optaget i 2026 og selv vælge et modelbaseret perspektiv på, hvordan AI kan ændre opgaver i forskellige fag.
            </p>
            <p className="leading-relaxed">
              Platformen vurderer ikke mennesker eller deres fremtid. AI-perspektivet er et opgavebaseret modelestimat for de uddannelser, der har en dokumenteret modelkobling. Det er slået fra som standard og bygger på en offentlig, deterministisk metode.
            </p>
            <p className="leading-relaxed text-[#667085]">
              Tallene her er vores bedste bud, baseret på statistik og modeller — ikke en garanti for, hvad der kommer til at ske for dig, dit optag eller din karriere. Officiel ansøgning sker altid via Optagelse.dk.
            </p>
            <p className="leading-relaxed text-[#667085]">
              Vi anbefaler desuden at tale med en studievejleder om dit konkrete valg — denne platform er ét godt input blandt flere, ikke en erstatning for personlig vejledning.
            </p>
          </div>

          {/* Column 3: Transparens Badges */}
          <div className="space-y-3 bg-[#F7F8FA] p-5 rounded-xl border border-[#E7E9EF] h-fit">
            <h3 className="text-xs font-bold text-[#12172B] uppercase tracking-wider">Transparens</h3>
            <ul className="space-y-2 font-medium text-[#12172B] text-xs">
              <li className="flex items-center gap-2 text-[#0B7A57]">✓ Offentlige datakilder</li>
              <li className="flex items-center gap-2 text-[#0B7A57]">✓ Dokumenteret metode</li>
              <li className="flex items-center gap-2 text-[#0B7A57]">✓ Ingen login eller personlig profil</li>
              <li className="flex items-center gap-2 text-[#0B7A57]">✓ Matchvalg gemmes ikke i en konto</li>
              <li className="flex items-center gap-2 text-[#0B7A57]">✓ Ingen reklamer eller kommercielle interesser</li>
            </ul>
            <p className="pt-1 text-[10px] leading-relaxed text-[#667085]">
              Hosting kan levere tekniske drifts- og performance-målinger. Matchværktøjet opretter ikke en personlig brugerprofil.
            </p>
          </div>
        </div>

        {/* Hub Directory: Internal SEO Links */}
        <div className="pt-8 border-t border-[#E7E9EF] grid grid-cols-2 md:grid-cols-4 gap-6 text-xs">
          <div className="space-y-2.5">
            <h3 className="font-bold text-[#12172B] uppercase tracking-wider text-[11px]">Uddannelser efter snit</h3>
            <ul className="space-y-1.5 text-[#545D71]">
              <li><Link href="/snit/alle-optaget" className="hover:text-[#12172B] hover:underline">Alle optaget (2026)</Link></li>
              <li><Link href="/snit/6" className="hover:text-[#12172B] hover:underline">Snit omkring 6</Link></li>
              <li><Link href="/snit/7" className="hover:text-[#12172B] hover:underline">Snit omkring 7</Link></li>
              <li><Link href="/snit/8" className="hover:text-[#12172B] hover:underline">Snit omkring 8</Link></li>
              <li><Link href="/snit/9" className="hover:text-[#12172B] hover:underline">Snit omkring 9</Link></li>
              <li><Link href="/snit/over-10" className="hover:text-[#12172B] hover:underline">Snit over 10</Link></li>
            </ul>
          </div>
          <div className="space-y-2.5">
            <h3 className="font-bold text-[#12172B] uppercase tracking-wider text-[11px]">Universiteter (2026)</h3>
            <ul className="space-y-1.5 text-[#545D71]">
              <li><Link href="/universitet/ku" className="hover:text-[#12172B] hover:underline">Københavns Universitet (KU)</Link></li>
              <li><Link href="/universitet/au" className="hover:text-[#12172B] hover:underline">Aarhus Universitet (AU)</Link></li>
              <li><Link href="/universitet/sdu" className="hover:text-[#12172B] hover:underline">Syddansk Universitet (SDU)</Link></li>
              <li><Link href="/universitet/aau" className="hover:text-[#12172B] hover:underline">Aalborg Universitet (AAU)</Link></li>
              <li><Link href="/universitet/cbs" className="hover:text-[#12172B] hover:underline">CBS</Link></li>
              <li><Link href="/universitet/dtu" className="hover:text-[#12172B] hover:underline">DTU</Link></li>
            </ul>
          </div>
          <div className="space-y-2.5">
            <h3 className="font-bold text-[#12172B] uppercase tracking-wider text-[11px]">Studiebyer</h3>
            <ul className="space-y-1.5 text-[#545D71]">
              <li><Link href="/by/koebenhavn" className="hover:text-[#12172B] hover:underline">København &amp; Frederiksberg</Link></li>
              <li><Link href="/by/aarhus" className="hover:text-[#12172B] hover:underline">Aarhus</Link></li>
              <li><Link href="/by/odense" className="hover:text-[#12172B] hover:underline">Odense</Link></li>
              <li><Link href="/by/aalborg" className="hover:text-[#12172B] hover:underline">Aalborg</Link></li>
              <li><Link href="/by/esbjerg" className="hover:text-[#12172B] hover:underline">Esbjerg</Link></li>
              <li><Link href="/by/roskilde" className="hover:text-[#12172B] hover:underline">Roskilde</Link></li>
            </ul>
          </div>
          <div className="space-y-2.5">
            <h3 className="font-bold text-[#12172B] uppercase tracking-wider text-[11px]">Populære fag</h3>
            <ul className="space-y-1.5 text-[#545D71]">
              <li><Link href="/fag/psykologi" className="hover:text-[#12172B] hover:underline">Psykologi</Link></li>
              <li><Link href="/fag/medicin" className="hover:text-[#12172B] hover:underline">Medicin</Link></li>
              <li><Link href="/fag/jura" className="hover:text-[#12172B] hover:underline">Jura</Link></li>
              <li><Link href="/fag/datalogi" className="hover:text-[#12172B] hover:underline">Datalogi</Link></li>
              <li><Link href="/fag/software" className="hover:text-[#12172B] hover:underline">Software &amp; IT</Link></li>
              <li><Link href="/fag/oekonomi" className="hover:text-[#12172B] hover:underline">Økonomi &amp; Polit</Link></li>
              <li><Link href="/fag/statskundskab" className="hover:text-[#12172B] hover:underline">Statskundskab</Link></li>
              <li><Link href="/fag/maskinmester" className="hover:text-[#12172B] hover:underline">Maskinmester</Link></li>
              <li><Link href="/fag/sygeplejerske" className="hover:text-[#12172B] hover:underline">Sygeplejerske</Link></li>
              <li><Link href="/fag/paedagog" className="hover:text-[#12172B] hover:underline">Pædagog</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-[#E7E9EF] space-y-2.5 text-xs">
          <h3 className="font-bold text-[#12172B] uppercase tracking-wider text-[11px]">Toplister (2026)</h3>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-[#545D71]">
            <Link href="/lister/hoejest-loen-efter-uddannelse" className="hover:text-[#12172B] hover:underline">
              Højest løn efter uddannelse
            </Link>
            <Link href="/lister/hoejest-loen-med-lavt-snit" className="hover:text-[#12172B] hover:underline">
              Højest løn med lavt snit
            </Link>
            <Link href="/lister/lavest-ledighed-uddannelser" className="hover:text-[#12172B] hover:underline">
              Lavest dimittendledighed
            </Link>
            <Link href="/lister/hoejest-frafald-uddannelser" className="hover:text-[#12172B] hover:underline">
              Højest 1.-års frafald
            </Link>
            <Link href="/lister/top-10-mest-ai-robuste-uddannelser" className="hover:text-[#12172B] hover:underline">
              Mest AI-robuste uddannelser
            </Link>
          </div>
        </div>

        {/* Middle Navigation & Datakilder */}
        <div className="pt-8 border-t border-[#E7E9EF] grid grid-cols-1 sm:grid-cols-2 gap-8 text-xs">
          <div className="space-y-3">
            <h3 className="font-bold text-[#12172B] uppercase tracking-wider text-[11px]">Mere om Uddannelsesindsigt</h3>
            <nav aria-label="Supplerende navigation" className="flex flex-wrap gap-x-6 gap-y-2 text-[#545D71]">
              <Link href="/retning" className="rounded hover:text-[#12172B] transition focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-2">Find din retning</Link>
              <Link href="/frister" className="rounded hover:text-[#12172B] transition focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-2">Frister (Kvote 1 &amp; 2)</Link>
              <Link href="/analyse" className="rounded hover:text-[#12172B] transition focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-2">AI-analyse</Link>
              <Link href="/evidens" className="rounded hover:text-[#12172B] transition focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-2">Kilder og metode</Link>
              <Link href="/om-os" className="rounded hover:text-[#12172B] transition focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-2">Om Uddannelsesindsigt</Link>
            </nav>
          </div>

          <div className="space-y-3">
            <h3 className="font-bold text-[#12172B] uppercase tracking-wider text-[11px]">Officielle Datakilder</h3>
            <div className="flex flex-wrap gap-2 text-[11px]">
              <a href="https://ufm.dk" target="_blank" rel="noopener noreferrer" className="bg-[#F7F8FA] border border-[#D8DBE4] px-2.5 py-1 rounded-md hover:text-[#12172B] transition">
                UFM (KOT) ↗
              </a>
              <a href="https://dst.dk" target="_blank" rel="noopener noreferrer" className="bg-[#F7F8FA] border border-[#D8DBE4] px-2.5 py-1 rounded-md hover:text-[#12172B] transition">
                Danmarks Statistik ↗
              </a>
              <a href="https://www.onetonline.org/" target="_blank" rel="noopener noreferrer" className="bg-[#F7F8FA] border border-[#D8DBE4] px-2.5 py-1 rounded-md hover:text-[#12172B] transition">
                O*NET ↗
              </a>
              <a href="https://www.oecd.org" target="_blank" rel="noopener noreferrer" className="bg-[#F7F8FA] border border-[#D8DBE4] px-2.5 py-1 rounded-md hover:text-[#12172B] transition">
                OECD & ESCO ↗
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Bar: Single Copyright + Data Timestamp */}
        <div className="pt-6 border-t border-[#E7E9EF] flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px]">
          <p className="text-[#667085]">
            © {new Date().getFullYear()} Uddannelsesindsigt • Uafhængig beslutningsstøtte
          </p>
          <div className="flex items-center gap-1.5 font-mono-data text-[#0B7A57] font-semibold">
            <span className="w-2 h-2 rounded-full bg-[#0F9D6E] animate-pulse"></span>
            <span>Optagelsesdata: {DATA_STATUS.catalogue.admissionsUpdatedLabel} · Model: {DATA_STATUS.scoring.updatedLabel}</span>
          </div>
        </div>

      </div>
    </footer>
  );
}
