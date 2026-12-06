import { getAllPrograms, createProgramSlug, type CatalogProgramItem } from "./slugs";
import {
  admission2026Institution,
  admission2026Label,
  admission2026Threshold,
  getAdmission2026,
} from "./admissions2026";
import { extractProgramCity } from "./textUtils";
import { stripStudyStart } from "./seoHelpers";
import {
  formatDkk,
  getUddannelseszoomByKot,
  resolveUddannelseszoomOutcomes,
} from "./uddannelseszoom";

export type HubKind = "snit" | "universitet" | "by" | "fag";

export interface HubConfig {
  kind: HubKind;
  slug: string;
  shortLabel: string;
  h1: string;
  seoTitle: string;
  description: string;
  intro: string;
  badge: string;
  searchHref: string;
  searchLabel: string;
  match: (program: EnrichedHubProgram) => boolean;
}

export interface EnrichedHubProgram {
  program: CatalogProgramItem;
  slug: string;
  title: string;
  cleanTitle: string;
  institution: string;
  city: string;
  kotNr: string;
  kvLabel: string;
  threshold: number | null;
  standbyRaw: string | null;
  kvote1Raw: string;
  payNyudd: number | null;
  pay10Aar: number | null;
  unempNyuddPct: number | null;
  afbrudPct: number | null;
  outcomeIsKandidat: boolean;
}

export interface HubPageData {
  config: HubConfig;
  items: EnrichedHubProgram[];
  stats: {
    total: number;
    withThreshold: number;
    allAdmitted: number;
    lowestThreshold: number | null;
    highestThreshold: number | null;
    payCount: number;
    lowestPay: number | null;
    highestPay: number | null;
  };
  faqs: Array<{ question: string; answer: string }>;
  siblingHubs: Array<{ slug: string; shortLabel: string; href: string }>;
}

const formatNum = (value: number) =>
  value.toLocaleString("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const GPA_HUBS: HubConfig[] = [
  {
    kind: "snit",
    slug: "alle-optaget",
    shortLabel: "Alle optaget",
    h1: "Uddannelser hvor alle blev optaget i 2026",
    seoTitle: "Alle optaget i 2026: 522 uddannelser | Uddannelsesindsigt",
    description:
      "Se alle 522 danske videregående uddannelser hvor alle kvalificerede ansøgere blev optaget i 2026 — inkl. løn og ledighed.",
    intro:
      "På over halvdelen af de danske videregående uddannelser i 2026 blev alle kvalificerede ansøgere optaget i Kvote 1. Her skal du opfylde de specifikke fagkrav, men der var ingen karaktergrænse i 2026.",
    badge: "Kvote 1 · optaget i 2026",
    searchHref: "/#valg?sort=alphabetical",
    searchLabel: "Søg i alle 2026-uddannelser",
    match: (p) => p.threshold === null && /alle optaget/i.test(p.kvote1Raw),
  },
  {
    kind: "snit",
    slug: "under-6",
    shortLabel: "Under 6,0",
    h1: "Hvad kan jeg læse med under 6 i snit? (2026)",
    seoTitle: "Hvad kan jeg læse med under 6 i snit? (2026)",
    description:
      "Se danske uddannelser med adgangskvotient under 6,0 i 2026 samt muligheder med Alle optaget og Kvote 2. Sammenlign uddannelser gratis.",
    intro:
      "Her ser du de uddannelser, der havde en registreret Kvote 1-kvotient under 6,0 ved optaget i 2026. Husk, at der desuden findes hundredvis af uddannelser, hvor alle kvalificerede ansøgere blev optaget.",
    badge: "Snit under 6,0 · 2026",
    searchHref: "/#valg?gpa=5.5&sort=closest",
    searchLabel: "Filtrér med 5,5 i snit i søgeværktøjet",
    match: (p) => p.threshold !== null && p.threshold < 6.0,
  },
  {
    kind: "snit",
    slug: "6",
    shortLabel: "Snit ~6",
    h1: "Hvad kan jeg læse med 6 i snit? (2026-tal)",
    seoTitle: "Hvad kan jeg læse med 6 i snit? (2026) | Uddannelsesindsigt",
    description:
      "Overblik over danske uddannelser omkring 6 i snit (5,5–6,9) ved optaget i 2026. Sammenlign Kvote 1-kvotienter, studiesteder og Kvote 2.",
    intro:
      "Med et karaktergennemsnit omkring 6 har du både adgang til uddannelser med kvotient i feltet 5,5–6,9 i 2026 og til de mange uddannelser med Alle optaget. Tjek altid de konkrete fagkrav hos uddannelsesstedet.",
    badge: "Snit 5,5–6,9 · 2026",
    searchHref: "/#valg?gpa=6&sort=closest",
    searchLabel: "Åbn søgeværktøjet med 6,0 i snit",
    match: (p) => p.threshold !== null && p.threshold >= 5.5 && p.threshold <= 6.9,
  },
  {
    kind: "snit",
    slug: "7",
    shortLabel: "Snit ~7",
    h1: "Hvad kan jeg læse med 7 i snit? (2026-tal)",
    seoTitle: "Hvad kan jeg læse med 7 i snit? (2026) | Uddannelsesindsigt",
    description:
      "Se hvilke danske uddannelser der lå omkring 7 i snit (6,0–7,9) ved optaget i 2026. Sammenlign universiteter, kvotienter og standby.",
    intro:
      "Et snit omkring 7 åbner for et bredt udvalg af bachelor- og professionsbacheloruddannelser. Tabellen nedenfor viser udbud med en registreret 2026-kvotient mellem 6,0 og 7,9.",
    badge: "Snit 6,0–7,9 · 2026",
    searchHref: "/#valg?gpa=7&sort=closest",
    searchLabel: "Åbn søgeværktøjet med 7,0 i snit",
    match: (p) => p.threshold !== null && p.threshold >= 6.0 && p.threshold <= 7.9,
  },
  {
    kind: "snit",
    slug: "8",
    shortLabel: "Snit ~8",
    h1: "Hvad kan jeg læse med 8 i snit? (2026-tal)",
    seoTitle: "Hvad kan jeg læse med 8 i snit? (2026) | Uddannelsesindsigt",
    description:
      "Se danske uddannelser med adgangskvotient omkring 8 (7,0–8,9) ved optaget i 2026. Sammenlign Kvote 1-tal, standby og studiesteder.",
    intro:
      "Med omkring 8 i snit ligger du i spændet for en stor del af de populære universitets- og erhvervsuddannelser. Her ser du alle matchede 2026-udbud med kvotient mellem 7,0 og 8,9.",
    badge: "Snit 7,0–8,9 · 2026",
    searchHref: "/#valg?gpa=8&sort=closest",
    searchLabel: "Åbn søgeværktøjet med 8,0 i snit",
    match: (p) => p.threshold !== null && p.threshold >= 7.0 && p.threshold <= 8.9,
  },
  {
    kind: "snit",
    slug: "9",
    shortLabel: "Snit ~9",
    h1: "Hvad kan jeg læse med 9 i snit? (2026-tal)",
    seoTitle: "Hvad kan jeg læse med 9 i snit? (2026) | Uddannelsesindsigt",
    description:
      "Overblik over danske uddannelser med adgangskvotient mellem 8,0 og 9,9 i 2026. Sammenlign universiteter, studiesteder og standby-pladser.",
    intro:
      "Et karaktergennemsnit omkring 9 giver adgang til langt de fleste danske uddannelser. Nedenfor ses de 2026-udbud, der havde en Kvote 1-kvotient mellem 8,0 og 9,9.",
    badge: "Snit 8,0–9,9 · 2026",
    searchHref: "/#valg?gpa=9&sort=closest",
    searchLabel: "Åbn søgeværktøjet med 9,0 i snit",
    match: (p) => p.threshold !== null && p.threshold >= 8.0 && p.threshold <= 9.9,
  },
  {
    kind: "snit",
    slug: "10",
    shortLabel: "Snit ~10",
    h1: "Hvad kan jeg læse med 10 i snit? (2026-tal)",
    seoTitle: "Hvad kan jeg læse med 10 i snit? (2026)",
    description:
      "Se danske uddannelser med adgangskvotient mellem 9,0 og 10,9 ved optaget i 2026, inkl. standby-tal og direkte sammenligning.",
    intro:
      "Med omkring 10 i snit kan du søge næsten alle danske uddannelser i Kvote 1. Her er udbuddene med de høje kvotienter mellem 9,0 og 10,9 ved optaget i 2026.",
    badge: "Snit 9,0–10,9 · 2026",
    searchHref: "/#valg?gpa=10&sort=closest",
    searchLabel: "Åbn søgeværktøjet med 10,0 i snit",
    match: (p) => p.threshold !== null && p.threshold >= 9.0 && p.threshold <= 10.9,
  },
  {
    kind: "snit",
    slug: "over-10",
    shortLabel: "Over 10,0",
    h1: "Uddannelser med adgangskvotient over 10 i 2026",
    seoTitle: "Uddannelser med snit over 10 i 2026 | Uddannelsesindsigt",
    description:
      "Se alle danske uddannelser med en Kvote 1-adgangskvotient på 10,0 eller derover i 2026, inkl. standby-kvotienter og studiesteder.",
    intro:
      "Her finder du de danske uddannelser, der havde de højeste registrerede Kvote 1-kvotienter på 10,0 eller derover ved optaget i 2026. Bemærk, at en høj kvotient afspejler søgning i forhold til pladser – ikke nødvendigvis uddannelsens kvalitet.",
    badge: "Snit 10,0+ · 2026",
    searchHref: "/#valg?sort=highest",
    searchLabel: "Sortér alle uddannelser efter højeste kvotient",
    match: (p) => p.threshold !== null && p.threshold >= 10.0,
  },
];

export const UNIVERSITY_HUBS: HubConfig[] = [
  {
    kind: "universitet",
    slug: "ku",
    shortLabel: "KU",
    h1: "Uddannelser på Københavns Universitet (KU) – 2026",
    seoTitle: "KU uddannelser & adgangskvotienter 2026",
    description:
      "Se alle matchede bacheloruddannelser på Københavns Universitet (KU) med Kvote 1-adgangskvotienter og standby-tal fra optaget i 2026.",
    intro:
      "Overblik over aktive 2026-uddannelsestilbud på Københavns Universitet (KU), sorteret efter Kvote 1-adgangskvotient. Klik på en uddannelse for at se historisk udvikling fra 2019 til 2026.",
    badge: "Københavns Universitet · 2026",
    searchHref: "/#valg?u=ku",
    searchLabel: "Søg og filtrér i KU-uddannelser",
    match: (p) => /københavns universitet/i.test(p.institution),
  },
  {
    kind: "universitet",
    slug: "au",
    shortLabel: "AU",
    h1: "Uddannelser på Aarhus Universitet (AU) – 2026",
    seoTitle: "AU uddannelser & adgangskvotienter 2026",
    description:
      "Udforsk alle matchede uddannelser på Aarhus Universitet (AU) med 2026-adgangskvotienter, standby-tal og direkte sammenligning.",
    intro:
      "Her finder du de aktive 2026-udbud på Aarhus Universitet (AU) med registrerede Kvote 1-tal. Sammenlign uddannelser side om side eller åbn enkeltsiden for historisk snitudvikling.",
    badge: "Aarhus Universitet · 2026",
    searchHref: "/#valg?u=au",
    searchLabel: "Søg og filtrér i AU-uddannelser",
    match: (p) => /aarhus universitet/i.test(p.institution),
  },
  {
    kind: "universitet",
    slug: "sdu",
    shortLabel: "SDU",
    h1: "Uddannelser på Syddansk Universitet (SDU) – 2026",
    seoTitle: "SDU uddannelser & adgangskvotienter 2026",
    description:
      "Se uddannelser på Syddansk Universitet (SDU) i Odense, Esbjerg, Kolding og Sønderborg med adgangskvotienter fra optaget i 2026.",
    intro:
      "Samlet oversigt over matchede 2026-uddannelser på Syddansk Universitet (SDU) på tværs af campusbyer, inkl. Kvote 1-kvotienter og standby-oplysninger.",
    badge: "Syddansk Universitet · 2026",
    searchHref: "/#valg?u=sdu",
    searchLabel: "Søg og filtrér i SDU-uddannelser",
    match: (p) => /syddansk universitet/i.test(p.institution),
  },
  {
    kind: "universitet",
    slug: "aau",
    shortLabel: "AAU",
    h1: "Uddannelser på Aalborg Universitet (AAU) – 2026",
    seoTitle: "AAU uddannelser & adgangskvotienter 2026",
    description:
      "Se alle matchede uddannelser på Aalborg Universitet (AAU) i Aalborg, København og Esbjerg med adgangskvotienter fra 2026.",
    intro:
      "Overblik over aktive 2026-uddannelsestilbud på Aalborg Universitet (AAU). Klik ind på en uddannelse for at se 2019–2026 udvikling og sammenligne alternativer.",
    badge: "Aalborg Universitet · 2026",
    searchHref: "/#valg?u=aau",
    searchLabel: "Søg og filtrér i AAU-uddannelser",
    match: (p) => /aalborg universitet/i.test(p.institution),
  },
  {
    kind: "universitet",
    slug: "cbs",
    shortLabel: "CBS",
    h1: "Uddannelser på CBS (Copenhagen Business School) – 2026",
    seoTitle: "CBS uddannelser & adgangskvotienter 2026",
    description:
      "Se bacheloruddannelser på CBS på Frederiksberg med Kvote 1-adgangskvotienter og standby-tal fra optaget i 2026.",
    intro:
      "Overblik over matchede 2026-bacheloruddannelser på Copenhagen Business School (CBS). Brug tabellen til at sammenligne kvotienter på HA- og erhvervsøkonomilinjer.",
    badge: "CBS · 2026",
    searchHref: "/#valg?u=cbs",
    searchLabel: "Søg og filtrér i CBS-uddannelser",
    match: (p) => /copenhagen business school/i.test(p.institution),
  },
  {
    kind: "universitet",
    slug: "dtu",
    shortLabel: "DTU",
    h1: "Uddannelser på DTU (Danmarks Tekniske Universitet) – 2026",
    seoTitle: "DTU uddannelser & adgangskvotienter 2026",
    description:
      "Se civil- og diplomingeniøruddannelser på DTU i Lyngby og Ballerup med Kvote 1-adgangskvotienter fra 2026.",
    intro:
      "Samlet overblik over matchede 2026-uddannelser på Danmarks Tekniske Universitet (DTU). Klik på den enkelte uddannelse for historiske kvotienter og sammenligning.",
    badge: "DTU · 2026",
    searchHref: "/#valg?u=dtu",
    searchLabel: "Søg og filtrér i DTU-uddannelser",
    match: (p) => /danmarks tekniske universitet/i.test(p.institution),
  },
  {
    kind: "universitet",
    slug: "ruc",
    shortLabel: "RUC",
    h1: "Uddannelser på Roskilde Universitet (RUC) – 2026",
    seoTitle: "RUC uddannelser & adgangskvotienter 2026",
    description:
      "Se bacheloruddannelser på Roskilde Universitet (RUC) med Kvote 1-tal og Alle optaget-status fra optaget i 2026.",
    intro:
      "Overblik over aktive 2026-uddannelsestilbud på Roskilde Universitet (RUC), inkl. kvotienter og direkte links til sammenligning.",
    badge: "Roskilde Universitet · 2026",
    searchHref: "/#valg?u=ruc",
    searchLabel: "Søg og filtrér i RUC-uddannelser",
    match: (p) => /roskilde universitet/i.test(p.institution),
  },
  {
    kind: "universitet",
    slug: "itu",
    shortLabel: "ITU",
    h1: "Uddannelser på IT-Universitetet i København (ITU) – 2026",
    seoTitle: "ITU uddannelser & adgangskvotienter 2026",
    description:
      "Se alle matchede it- og softwareuddannelser på IT-Universitetet i København (ITU) med adgangskvotienter fra 2026.",
    intro:
      "Overblik over aktive 2026-bacheloruddannelser på IT-Universitetet i København (ITU) med Kvote 1-adgangskvotienter og standby-tal.",
    badge: "IT-Universitetet · 2026",
    searchHref: "/#valg?u=itu",
    searchLabel: "Søg og filtrér i ITU-uddannelser",
    match: (p) => /it-universitet/i.test(p.institution),
  },
  {
    kind: "universitet",
    slug: "kp",
    shortLabel: "KP",
    h1: "Uddannelser på Københavns Professionshøjskole (KP) – 2026",
    seoTitle: "KP uddannelser & adgangskvotienter 2026",
    description:
      "Se professionsbacheloruddannelser på Københavns Professionshøjskole (KP) med 2026-adgangskvotienter og studiesteder.",
    intro:
      "Samlet oversigt over aktive 2026-udbud på Københavns Professionshøjskole (KP), herunder pædagog, sygeplejerske, lærer, socialrådgiver og sundhedsfag.",
    badge: "Københavns Professionshøjskole · 2026",
    searchHref: "/#valg?u=professionshojskole",
    searchLabel: "Søg i professionshøjskoler",
    match: (p) => /københavns professionshøjskole/i.test(p.institution),
  },
  {
    kind: "universitet",
    slug: "via",
    shortLabel: "VIA",
    h1: "Uddannelser på VIA University College – 2026",
    seoTitle: "VIA uddannelser & adgangskvotienter 2026",
    description:
      "Se professionsbacheloruddannelser på VIA University College i Aarhus, Horsens, Viborg, Randers og Herning med 2026-tal.",
    intro:
      "Overblik over aktive 2026-uddannelsestilbud på Professionshøjskolen VIA University College på tværs af Midtjylland.",
    badge: "VIA University College · 2026",
    searchHref: "/#valg?u=professionshojskole",
    searchLabel: "Søg i professionshøjskoler",
    match: (p) => /professionshøjskolen via/i.test(p.institution),
  },
];

export const CITY_HUBS: HubConfig[] = [
  {
    kind: "by",
    slug: "koebenhavn",
    shortLabel: "København",
    h1: "Uddannelser i København & Frederiksberg – 2026",
    seoTitle: "Uddannelser i København: Adgangskvotienter 2026",
    description:
      "Se over 150 videregående uddannelser i København og Frederiksberg med Kvote 1-adgangskvotienter fra optaget i 2026.",
    intro:
      "Samlet overblik over aktive 2026-uddannelser med studiested i København og på Frederiksberg — på tværs af KU, CBS, ITU, KP, erhvervsakademier og kunstneriske uddannelser.",
    badge: "Studieby: København · 2026",
    searchHref: "/#valg?q=københavn",
    searchLabel: "Søg uddannelser i København",
    match: (p) => /^københavn|^frederiksberg/i.test(p.city),
  },
  {
    kind: "by",
    slug: "aarhus",
    shortLabel: "Aarhus",
    h1: "Uddannelser i Aarhus – Adgangskvotienter 2026",
    seoTitle: "Uddannelser i Aarhus: Adgangskvotienter 2026",
    description:
      "Udforsk over 100 videregående uddannelser i Aarhus (AU, VIA, DMJX, EAAA m.fl.) med Kvote 1-kvotienter fra 2026.",
    intro:
      "Her finder du alle matchede 2026-uddannelser i Aarhus (Aarhus C og Aarhus N) på tværs af universitet, professionshøjskole og erhvervsakademi.",
    badge: "Studieby: Aarhus · 2026",
    searchHref: "/#valg?q=aarhus",
    searchLabel: "Søg uddannelser i Aarhus",
    match: (p) => /^aarhus/i.test(p.city),
  },
  {
    kind: "by",
    slug: "odense",
    shortLabel: "Odense",
    h1: "Uddannelser i Odense – Adgangskvotienter 2026",
    seoTitle: "Uddannelser i Odense: Adgangskvotienter 2026",
    description:
      "Se 100 videregående uddannelser i Odense (SDU og UCL) med Kvote 1-adgangskvotienter og Alle optaget-status fra 2026.",
    intro:
      "Overblik over matchede 2026-uddannelsestilbud i Odense (Odense C og Odense M), inkl. Kvote 1-tal og direkte link til sammenligning.",
    badge: "Studieby: Odense · 2026",
    searchHref: "/#valg?q=odense",
    searchLabel: "Søg uddannelser i Odense",
    match: (p) => /^odense/i.test(p.city),
  },
  {
    kind: "by",
    slug: "aalborg",
    shortLabel: "Aalborg",
    h1: "Uddannelser i Aalborg – Adgangskvotienter 2026",
    seoTitle: "Uddannelser i Aalborg: Adgangskvotienter 2026",
    description:
      "Se 90 videregående uddannelser i Aalborg (AAU og UCN) med Kvote 1-adgangskvotienter fra optaget i 2026.",
    intro:
      "Samlet oversigt over aktive 2026-uddannelser i Aalborg på tværs af Aalborg Universitet og UCN.",
    badge: "Studieby: Aalborg · 2026",
    searchHref: "/#valg?q=aalborg",
    searchLabel: "Søg uddannelser i Aalborg",
    match: (p) => /^aalborg/i.test(p.city),
  },
  {
    kind: "by",
    slug: "esbjerg",
    shortLabel: "Esbjerg",
    h1: "Uddannelser i Esbjerg – Adgangskvotienter 2026",
    seoTitle: "Uddannelser i Esbjerg: Adgangskvotienter 2026",
    description:
      "Se videregående uddannelser i Esbjerg (SDU, AAU, UC SYD m.fl.) med Kvote 1-adgangskvotienter fra 2026.",
    intro:
      "Overblik over aktive 2026-uddannelser i Esbjerg og Esbjerg Ø med adgangskvotienter og direkte sammenligningsmuligheder.",
    badge: "Studieby: Esbjerg · 2026",
    searchHref: "/#valg?q=esbjerg",
    searchLabel: "Søg uddannelser i Esbjerg",
    match: (p) => /^esbjerg/i.test(p.city),
  },
  {
    kind: "by",
    slug: "roskilde",
    shortLabel: "Roskilde",
    h1: "Uddannelser i Roskilde – Adgangskvotienter 2026",
    seoTitle: "Uddannelser i Roskilde: Adgangskvotienter 2026",
    description:
      "Se videregående uddannelser i Roskilde (RUC, Absalon, Zealand m.fl.) med Kvote 1-adgangskvotienter fra 2026.",
    intro:
      "Samlet overblik over matchede 2026-uddannelser med studiested i Roskilde.",
    badge: "Studieby: Roskilde · 2026",
    searchHref: "/#valg?q=roskilde",
    searchLabel: "Søg uddannelser i Roskilde",
    match: (p) => /^roskilde/i.test(p.city),
  },
];

export const SUBJECT_HUBS: HubConfig[] = [
  {
    kind: "fag",
    slug: "psykologi",
    shortLabel: "Psykologi",
    h1: "Psykologi: Adgangskvotienter 2026 på alle universiteter",
    seoTitle: "Psykologi adgangskvotient 2026 (KU, AU, SDU, AAU)",
    description:
      "Sammenlign Kvote 1-adgangskvotienter for Psykologi i 2026 på KU, AU, SDU (Odense og Esbjerg) og AAU inkl. standby og historisk udvikling.",
    intro:
      "Psykologi udbydes flere steder i Danmark med forskellig adgangskvotient. Her kan du sammenligne alle aktive 2026-udbud af Psykologi side om side.",
    badge: "Fagoverblik: Psykologi · 2026",
    searchHref: "/#valg?q=psykologi",
    searchLabel: "Søg Psykologi i søgeværktøjet",
    match: (p) => /^psykologi,/i.test(p.title),
  },
  {
    kind: "fag",
    slug: "medicin",
    shortLabel: "Medicin",
    h1: "Medicin (læge): Adgangskvotienter 2026 i Danmark",
    seoTitle: "Medicin adgangskvotient 2026 (KU, AU, SDU, AAU)",
    description:
      "Sammenlign Kvote 1-kvotienter for Medicin i 2026 på KU, AU, SDU (Odense/Esbjerg), AAU og Køge inkl. løn og ledighed.",
    intro:
      "Overblik over de aktive 2026-udbud af Medicin i kataloget med Kvote 1-kvotienter og standby-oplysninger.",
    badge: "Fagoverblik: Medicin · 2026",
    searchHref: "/#valg?q=medicin",
    searchLabel: "Søg Medicin i søgeværktøjet",
    match: (p) => /^medicin,/i.test(p.title),
  },
  {
    kind: "fag",
    slug: "jura",
    shortLabel: "Jura",
    h1: "Jura: Adgangskvotienter 2026 på alle universiteter",
    seoTitle: "Jura adgangskvotient 2026 (KU, AU, SDU, AAU)",
    description:
      "Sammenlign Kvote 1-adgangskvotienter for Jura i 2026 i København, Aarhus, Odense, Esbjerg og Aalborg inkl. standby-tal.",
    intro:
      "Sammenlign alle aktive 2026-udbud af Jura på tværs af danske universiteter, og se hvor adgangskvotienten ligger lavest og højest.",
    badge: "Fagoverblik: Jura · 2026",
    searchHref: "/#valg?q=jura",
    searchLabel: "Søg Jura i søgeværktøjet",
    match: (p) => /^jura,/i.test(p.title),
  },
  {
    kind: "fag",
    slug: "datalogi",
    shortLabel: "Datalogi",
    h1: "Datalogi: Adgangskvotienter 2026 på alle universiteter",
    seoTitle: "Datalogi adgangskvotient 2026 (KU, AU, SDU, AAU)",
    description:
      "Se og sammenlign Kvote 1-adgangskvotienter for Datalogi i 2026 i København, Aarhus, Odense og Aalborg.",
    intro:
      "Overblik over alle aktive 2026-udbud af Datalogi i Danmark — inkl. Kvote 1-tal, standby og valgfrit AI-perspektiv.",
    badge: "Fagoverblik: Datalogi · 2026",
    searchHref: "/#valg?q=datalogi",
    searchLabel: "Søg Datalogi i søgeværktøjet",
    match: (p) => /^datalogi,/i.test(p.title),
  },
  {
    kind: "fag",
    slug: "sygeplejerske",
    shortLabel: "Sygeplejerske",
    h1: "Sygeplejerske: Adgangskvotienter 2026 i hele landet",
    seoTitle: "Sygeplejerske adgangskvotient 2026 – alle byer",
    description:
      "Sammenlign alle 42 aktive sygeplejerskeuddannelser i Danmark med Kvote 1-tal og Alle optaget-status fra optaget i 2026.",
    intro:
      "Sygeplejerskeuddannelsen udbydes i hele Danmark med både sommer-, vinter- og e-læringsoptag. Her er alle matchede 2026-udbud samlet ét sted.",
    badge: "Fagoverblik: Sygeplejerske · 2026",
    searchHref: "/#valg?q=sygeplejerske",
    searchLabel: "Søg Sygeplejerske i søgeværktøjet",
    match: (p) => /sygeplejerske/i.test(p.title),
  },
  {
    kind: "fag",
    slug: "paedagog",
    shortLabel: "Pædagog",
    h1: "Pædagog: Adgangskvotienter 2026 i hele landet",
    seoTitle: "Pædagog adgangskvotient 2026 – alle studiesteder",
    description:
      "Se alle 41 aktive pædagoguddannelser i Danmark med Kvote 1-kvotienter og Alle optaget-status fra optaget i 2026.",
    intro:
      "Sammenlign alle aktive 2026-udbud af pædagoguddannelsen på tværs af professionshøjskoler og studiebyer i Danmark.",
    badge: "Fagoverblik: Pædagog · 2026",
    searchHref: "/#valg?q=pædagog",
    searchLabel: "Søg Pædagog i søgeværktøjet",
    match: (p) => /pædagog,/i.test(p.title),
  },
  {
    kind: "fag",
    slug: "laerer",
    shortLabel: "Lærer",
    h1: "Læreruddannelsen: Adgangskvotienter 2026 i Danmark",
    seoTitle: "Læreruddannelsen adgangskvotient 2026 – alle byer",
    description:
      "Overblik over 30 aktive læreruddannelser i Danmark med Kvote 1-adgangskvotienter og Alle optaget-status fra optaget i 2026.",
    intro:
      "Sammenlign folkeskolelæreruddannelsen og Den Frie Lærerskole på tværs af studiesteder i Danmark ud fra optaget i 2026.",
    badge: "Fagoverblik: Lærer · 2026",
    searchHref: "/#valg?q=lærer",
    searchLabel: "Søg Læreruddannelsen i søgeværktøjet",
    match: (p) => /folkeskolelærer|lærer til de frie skoler/i.test(p.title),
  },
  {
    kind: "fag",
    slug: "erhvervsoekonomi",
    shortLabel: "Erhvervsøkonomi (HA)",
    h1: "Erhvervsøkonomi (HA): Adgangskvotienter 2026",
    seoTitle: "Erhvervsøkonomi (HA) adgangskvotient 2026",
    description:
      "Sammenlign HA og erhvervsøkonomi på CBS, AU, SDU og AAU med Kvote 1-adgangskvotienter og standby-tal fra optaget i 2026.",
    intro:
      "Overblik over alle aktive 2026-udbud inden for Erhvervsøkonomi (HA) på tværs af CBS og de danske universiteter.",
    badge: "Fagoverblik: Erhvervsøkonomi · 2026",
    searchHref: "/#valg?q=erhvervsøkonomi",
    searchLabel: "Søg Erhvervsøkonomi i søgeværktøjet",
    match: (p) => /^erhvervsøkonomi/i.test(p.title),
  },
  {
    kind: "fag",
    slug: "fysioterapeut",
    shortLabel: "Fysioterapeut",
    h1: "Fysioterapeut: Adgangskvotienter 2026 i Danmark",
    seoTitle: "Fysioterapeut adgangskvotient 2026 – alle byer",
    description:
      "Se alle 15 aktive fysioterapeutuddannelser i Danmark med Kvote 1-adgangskvotienter og studiesteder fra optaget i 2026.",
    intro:
      "Sammenlign fysioterapeutuddannelsen på tværs af studiesteder og professionshøjskoler i Danmark ud fra 2026-optaget.",
    badge: "Fagoverblik: Fysioterapeut · 2026",
    searchHref: "/#valg?q=fysioterapeut",
    searchLabel: "Søg Fysioterapeut i søgeværktøjet",
    match: (p) => /fysioterapeut/i.test(p.title),
  },
  {
    kind: "fag",
    slug: "socialraadgiver",
    shortLabel: "Socialrådgiver",
    h1: "Socialrådgiver: Adgangskvotienter 2026 i Danmark",
    seoTitle: "Socialrådgiver adgangskvotient 2026 – alle byer",
    description:
      "Se alle 27 aktive socialrådgiveruddannelser i Danmark med Kvote 1-tal og Alle optaget-status fra optaget i 2026.",
    intro:
      "Samlet overblik over socialrådgiveruddannelsen i hele landet med 2026-optagelsestal og direkte links til sammenligning.",
    badge: "Fagoverblik: Socialrådgiver · 2026",
    searchHref: "/#valg?q=socialrådgiver",
    searchLabel: "Søg Socialrådgiver i søgeværktøjet",
    match: (p) => /socialrådgiver/i.test(p.title),
  },
  {
    kind: "fag",
    slug: "oekonomi",
    shortLabel: "Økonomi & Polit",
    h1: "Økonomi og Polit: Adgangskvotienter 2026 i Danmark",
    seoTitle: "Økonomi og Polit adgangskvotient 2026 (KU, AU, SDU)",
    description:
      "Sammenlign Kvote 1-adgangskvotienter, startløn og dimittendledighed for Økonomi og Polit på KU, AU og SDU i 2026.",
    intro:
      "Overblik over samfundsøkonomiske bacheloruddannelser (Økonomi/Polit, Matematik-økonomi og Politik og økonomi) med KOT 2026-tal og Uddannelseszoom.",
    badge: "Fagoverblik: Økonomi · 2026",
    searchHref: "/#valg?q=økonomi",
    searchLabel: "Søg Økonomi i søgeværktøjet",
    match: (p) => /^(økonomi|polit|nationaløkonomi|matematisk økonomi|economics)/i.test(p.title),
  },
  {
    kind: "fag",
    slug: "statskundskab",
    shortLabel: "Statskundskab",
    h1: "Statskundskab: Adgangskvotienter 2026 på alle universiteter",
    seoTitle: "Statskundskab adgangskvotient 2026 (KU, AU, SDU, AAU)",
    description:
      "Se og sammenlign Statskundskab i København, Aarhus, Odense og Aalborg: Kvote 1-tal i 2026, frafald, startløn og ledighed.",
    intro:
      "Statskundskab udbydes på fire danske universiteter med tydelige forskelle i Kvote 1-kvotient. Sammenlign adgangstal, løn og studiehverdag side om side.",
    badge: "Fagoverblik: Statskundskab · 2026",
    searchHref: "/#valg?q=statskundskab",
    searchLabel: "Søg Statskundskab i søgeværktøjet",
    match: (p) => /^statskundskab/i.test(p.title),
  },
  {
    kind: "fag",
    slug: "tandlaege",
    shortLabel: "Tandlæge (Odontologi)",
    h1: "Tandlæge (Odontologi): Adgangskvotienter 2026",
    seoTitle: "Tandlæge (Odontologi) adgangskvotient 2026 (KU og AU)",
    description:
      "Se Kvote 1-adgangskvotienter, startløn og dimittendledighed for Odontologi (tandlæge) på Københavns og Aarhus Universitet i 2026.",
    intro:
      "Tandlægeuddannelsen (Odontologi) udbydes på KU og AU og ligger blandt landets absolut højeste på både Kvote 1-kvotient og registreret startløn.",
    badge: "Fagoverblik: Odontologi · 2026",
    searchHref: "/#valg?q=odontologi",
    searchLabel: "Søg Odontologi i søgeværktøjet",
    match: (p) => /^odontologi|tandlæge/i.test(p.title),
  },
  {
    kind: "fag",
    slug: "software",
    shortLabel: "Software & IT",
    h1: "Software og IT-uddannelser: Adgangskvotienter 2026",
    seoTitle: "Software og IT-uddannelser: Adgangskvotient 2026",
    description:
      "Sammenlign software-, datamatiker- og IT-uddannelser i Danmark med Kvote 1-tal i 2026, startløn, ledighed og Alle optaget-status.",
    intro:
      "Bredt overblik over 2026-udbud inden for softwareudvikling, datamatiker, IT-arkitektur og it-sikkerhed med både adgangskvotienter og observeret startløn.",
    badge: "Fagoverblik: Software & IT · 2026",
    searchHref: "/#valg?q=software",
    searchLabel: "Søg Software & IT i søgeværktøjet",
    match: (p) => /software|datamatiker|it-arkitektur|webudvikling|it-sikkerhed/i.test(p.title),
  },
  {
    kind: "fag",
    slug: "jordemoder",
    shortLabel: "Jordemoder",
    h1: "Jordemoder: Adgangskvotienter 2026 i Danmark",
    seoTitle: "Jordemoder adgangskvotient 2026 – alle byer",
    description:
      "Se alle aktive jordemoderuddannelser i Danmark med Kvote 1-kvotienter i 2026, standby, startløn og 1.-års frafald.",
    intro:
      "Sammenlign alle aktive 2026-udbud af jordemoderuddannelsen (sommer- og vinterstart) på tværs af København, Esbjerg og Aalborg.",
    badge: "Fagoverblik: Jordemoder · 2026",
    searchHref: "/#valg?q=jordemoder",
    searchLabel: "Søg Jordemoder i søgeværktøjet",
    match: (p) => /jordemoder/i.test(p.title),
  },
  {
    kind: "fag",
    slug: "maskinmester",
    shortLabel: "Maskinmester",
    h1: "Maskinmester: Optag, startløn og ledighed 2026",
    seoTitle: "Maskinmester: Optag, løn og ledighed 2026",
    description:
      "Overblik over maskinmesteruddannelsen i hele landet med optagelsesstatus i 2026 samt observeret startløn, ledighed og frafald.",
    intro:
      "Maskinmesteruddannelsen optager uden for det traditionelle kvotesystem og kombinerer lav ledighed med høj observeret startløn i UFM Uddannelseszoom.",
    badge: "Fagoverblik: Maskinmester · 2026",
    searchHref: "/#valg?q=maskinmester",
    searchLabel: "Søg Maskinmester i søgeværktøjet",
    match: (p) => /maskinmester/i.test(p.title),
  },
];

export const ALL_HUBS_BY_KIND: Record<HubKind, HubConfig[]> = {
  snit: GPA_HUBS,
  universitet: UNIVERSITY_HUBS,
  by: CITY_HUBS,
  fag: SUBJECT_HUBS,
};

export const ALL_HUB_PATHS: Array<{ kind: HubKind; slug: string; href: string }> = (
  Object.keys(ALL_HUBS_BY_KIND) as HubKind[]
).flatMap((kind) =>
  ALL_HUBS_BY_KIND[kind].map((hub) => ({
    kind,
    slug: hub.slug,
    href: `/${kind}/${hub.slug}`,
  })),
);

function getActiveEnrichedPrograms(): EnrichedHubProgram[] {
  return getAllPrograms()
    .map((program) => {
      const admission = getAdmission2026(program);
      if (admission.kind !== "matched") return null;
      const title = String(program.udbud_titel || "");
      const standby = admission.record.standby_raw ? String(admission.record.standby_raw).trim() : "";
      const kotNr = String(program.kot_nr || "");
      const outcomes = resolveUddannelseszoomOutcomes(getUddannelseszoomByKot(kotNr));
      return {
        program,
        slug: createProgramSlug(program),
        title,
        cleanTitle: stripStudyStart(title),
        institution: admission2026Institution(program),
        city: extractProgramCity(title),
        kotNr,
        kvLabel: admission2026Label(admission),
        threshold: admission2026Threshold(admission),
        standbyRaw: standby && standby !== "-" && standby !== "–" ? standby : null,
        kvote1Raw: admission.record.kvote1_raw,
        payNyudd: outcomes?.payNyudd ?? null,
        pay10Aar: outcomes?.pay10Aar ?? null,
        unempNyuddPct: outcomes?.unempNyuddPct ?? null,
        afbrudPct: outcomes?.afbrudPct ?? null,
        outcomeIsKandidat: outcomes?.outcomeIsKandidat ?? false,
      };
    })
    .filter((item): item is EnrichedHubProgram => item !== null);
}

export function getHubConfig(kind: HubKind, slug: string): HubConfig | undefined {
  return ALL_HUBS_BY_KIND[kind].find((h) => h.slug === slug);
}

export function getHubPageData(kind: HubKind, slug: string): HubPageData | null {
  const config = getHubConfig(kind, slug);
  if (!config) return null;

  const items = getActiveEnrichedPrograms()
    .filter(config.match)
    .sort((a, b) => {
      if (a.threshold !== null && b.threshold !== null) {
        if (b.threshold !== a.threshold) return b.threshold - a.threshold;
      } else if (a.threshold !== null) {
        return -1;
      } else if (b.threshold !== null) {
        return 1;
      }
      return a.cleanTitle.localeCompare(b.cleanTitle, "da");
    });

  const numericThresholds = items
    .map((item) => item.threshold)
    .filter((val): val is number => val !== null);
  const allAdmitted = items.filter(
    (item) => item.threshold === null && /alle optaget/i.test(item.kvote1Raw),
  ).length;
  const lowestThreshold = numericThresholds.length > 0 ? Math.min(...numericThresholds) : null;
  const highestThreshold = numericThresholds.length > 0 ? Math.max(...numericThresholds) : null;
  const numericPays = items
    .map((item) => item.payNyudd)
    .filter((val): val is number => val !== null);
  const lowestPay = numericPays.length > 0 ? Math.min(...numericPays) : null;
  const highestPay = numericPays.length > 0 ? Math.max(...numericPays) : null;

  const rangeSentence =
    lowestThreshold !== null && highestThreshold !== null
      ? lowestThreshold === highestThreshold
        ? `Den registrerede Kvote 1-kvotient i 2026 var ${formatNum(lowestThreshold)}.`
        : `De registrerede Kvote 1-kvotienter i 2026 spændte fra ${formatNum(lowestThreshold)} til ${formatNum(highestThreshold)}.`
      : "Alle viste udbud havde status uden fast talgrænse i 2026.";

  const faqs = [
    {
      question: `Hvor mange uddannelser indgår i oversigten "${config.shortLabel}"?`,
      answer: `Oversigten viser ${items.length} matchede 2026-udbud (${numericThresholds.length} med numerisk Kvote 1-kvotient og ${allAdmitted} med Alle optaget). ${rangeSentence}`,
    },
    ...(numericPays.length > 0 && lowestPay !== null && highestPay !== null
      ? [
          {
            question: `Hvad er startlønnen for uddannelser i "${config.shortLabel}"?`,
            answer:
              lowestPay === highestPay
                ? `For ${numericPays.length} matchede udbud i UFM Uddannelseszoom (juni 2026) er den registrerede median-startløn ${formatDkk(lowestPay)} inkl. pension.`
                : `Blandt ${numericPays.length} matchede udbud i UFM Uddannelseszoom (juni 2026) spænder den observerede median-startløn fra ${formatDkk(lowestPay)} til ${formatDkk(highestPay)} pr. måned inkl. pension (inkl. kandidatoverbygning, hvor markeret).`,
          },
        ]
      : []),
    {
      question: "Er adgangskvotienterne fra 2026 en garanti for optagelse?",
      answer:
        "Nej. En adgangskvotient viser den laveste registrerede Kvote 1-kvotient ved optaget i 2026 og kan ændre sig fra år til år. Kontrollér altid aktuelle fagkrav og frister hos uddannelsesstedet og UddannelsesGuiden.",
    },
    {
      question: "Hvordan kan jeg sammenligne uddannelserne med mit eget snit?",
      answer:
        "Du kan enten åbne søgeværktøjet direkte med dit eget gymnasiale snit eller vælge op til tre uddannelser i sammenligningsværktøjet for at se kvotienter, studiesteder og et valgfrit AI-perspektiv side om side.",
    },
  ];

  const siblingHubs = ALL_HUBS_BY_KIND[kind]
    .filter((h) => h.slug !== slug)
    .map((h) => ({
      slug: h.slug,
      shortLabel: h.shortLabel,
      href: `/${kind}/${h.slug}`,
    }));

  return {
    config,
    items,
    stats: {
      total: items.length,
      withThreshold: numericThresholds.length,
      allAdmitted,
      lowestThreshold,
      highestThreshold,
      payCount: numericPays.length,
      lowestPay,
      highestPay,
    },
    faqs,
    siblingHubs,
  };
}
