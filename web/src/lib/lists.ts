import { getAllPrograms } from "./slugs";
import { getEnrichedScores } from "./domainScoring";
import { normalizeProgramName } from "./programName";
import { roundAiScore } from "./aiPresentation";
import { admission2026Label, admission2026Threshold, getAdmission2026 } from "./admissions2026";
import { BROWSE_COVERAGE } from "./browseCoverage";
import {
  formatDkk,
  formatPct,
  getUddannelseszoomByKot,
  resolveUddannelseszoomOutcomes,
} from "./uddannelseszoom";

export { normalizeProgramName };

export interface ProgramItem {
  id: string;
  udbud_titel: string;
  institution?: string;
  institution_navn?: string;
  by?: string;
  kot_nr?: number | string;
  latest_kvotient?: string;
  scores?: {
    automation_risk?: number;
    augmentation_potential?: number;
    labour_demand?: number;
    salary_growth?: number;
    ai_dataset_version?: string;
    ai_model_status?: string;
    ai_mapping_confidence?: "HIGH" | "MEDIUM" | "LOW" | "UNKNOWN";
    ai_is_baseline_estimate?: boolean;
  };
  skills_hierarchy?: {
    tasks?: string;
    skills?: string[];
    learning_outcomes?: string;
  };
  rag_evidence?: Array<{ source?: string; page?: string; quote?: string }>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

export interface ListItemDetails {
  payNyudd?: number | null;
  pay10Aar?: number | null;
  unempNyuddPct?: number | null;
  afbrudPct?: number | null;
  cohortN?: number | null;
  outcomeIsKandidat?: boolean;
  kandidatTitle?: string | null;
}

export interface ListValueResult {
  display: string;
  numeric: number;
  raw: unknown;
  secondaryLabel?: string;
  tieBreaker?: number;
  details?: ListItemDetails;
}

export interface ListConfig {
  slug: string;
  title: string;
  seoTitle?: string;
  dataKind?: "observed_register" | "observed_kot" | "model_ai";
  badge: string;
  description: string;
  introHedge: string;
  metricLabel: string;
  limit: number;
  getValue: (p: ProgramItem) => ListValueResult;
  sortOrder: "asc" | "desc";
  filter?: (p: ProgramItem) => boolean;
  readerQuestions?: Array<{ question: string; answer: string }>;
}

const isExcludedAdmissionStatus = (raw: string | undefined | null) =>
  /ikke oprettet|ingen optaget/i.test(String(raw ?? ""));

const buildObservedSecondaryLabel = (params: {
  pay10Aar?: number | null;
  unempNyuddPct?: number | null;
  payNyudd?: number | null;
  cohortN?: number | null;
  outcomeIsKandidat?: boolean;
  kandidatTitle?: string | null;
  includePay?: boolean;
  includeUnemp?: boolean;
  includeCohortN?: boolean;
}) => {
  const parts: string[] = [];
  if (params.includePay && params.payNyudd !== null && params.payNyudd !== undefined) {
    parts.push(`Startløn: ${formatDkk(params.payNyudd)}`);
  }
  if (params.pay10Aar !== null && params.pay10Aar !== undefined) {
    parts.push(`Efter 10 år: ${formatDkk(params.pay10Aar)}`);
  }
  if (params.includeUnemp && params.unempNyuddPct !== null && params.unempNyuddPct !== undefined) {
    parts.push(`Ledighed: ${formatPct(params.unempNyuddPct)}`);
  }
  if (params.includeCohortN && params.cohortN !== null && params.cohortN !== undefined) {
    parts.push(`n=${params.cohortN.toLocaleString("da-DK")}`);
  }
  if (params.outcomeIsKandidat && params.kandidatTitle) {
    parts.push(`via kandidat (${params.kandidatTitle})`);
  } else if (params.outcomeIsKandidat) {
    parts.push("via kandidat");
  }
  return parts.length > 0 ? parts.join(" · ") : undefined;
};

export const LIST_CONFIGS: Record<string, ListConfig> = {
  "top-10-mest-ai-robuste-uddannelser": {
    slug: "top-10-mest-ai-robuste-uddannelser",
    title: "Top 10 Mest AI-robuste Uddannelser i Danmark",
    seoTitle: "AI-robuste uddannelser i Danmark 2026",
    badge: "AI-modelestimat · O*NET 31.0 med oplyst dækning",
    description: `De 10 højeste AI-modelestimater blandt de ${BROWSE_COVERAGE.aiProgrammeCount} aktive 2026-udbud med O*NET 31.0-dækning. ${BROWSE_COVERAGE.programmeCount - BROWSE_COVERAGE.aiProgrammeCount} aktive udbud uden en defensibel programkobling er udeladt.`,
    introHedge: `Listen omfatter kun ${BROWSE_COVERAGE.aiProgrammeCount} af ${BROWSE_COVERAGE.programmeCount} aktive 2026-udbud. AI-robusthed er et opgavebaseret crosswalk-/modelestimat, ikke observerede danske jobudfald, en automatiseringssandsynlighed eller en anbefaling om at vælge uddannelsen.`,
    metricLabel: "AI-robusthed",
    limit: 10,
    getValue: (p) => {
      const enriched = getEnrichedScores(p.udbud_titel, p.scores);
      const val = enriched.ai_resilience;
      return { display: `ca. ${roundAiScore(val)}/100`, numeric: val, raw: val };
    },
    sortOrder: "desc",
    filter: (p) => getEnrichedScores(p.udbud_titel, p.scores).ranking_eligible.ai,
    readerQuestions: [
      {
        question: "Er en høj AI-robusthed en garanti for arbejde?",
        answer: "Nej. AI-robusthed er et modelestimat for opgavernes karakter og skal læses sammen med fagligt indhold, dine interesser og datakvaliteten.",
      },
      {
        question: "Hvordan beregnes AI-robusthed?",
        answer: "Modellen kombinerer estimeret automatiseringsrisiko og augmentationspotentiale. Se den aktuelle formel, modelversion og kildebegrænsninger på evidenssiden.",
      },
    ],
  },
  "top-10-stoerste-ai-omstilling": {
    slug: "top-10-stoerste-ai-omstilling",
    title: "Top 10 Uddannelser i Størst AI-omstilling",
    seoTitle: "AI-omstilling i uddannelser 2026",
    badge: "AI-modelestimat · O*NET 31.0 med oplyst dækning",
    description: `De 10 laveste AI-modelestimater blandt ${BROWSE_COVERAGE.aiProgrammeCount} aktive 2026-udbud med O*NET 31.0. Handler om opgaveforandring — ikke om at fag forsvinder.`,
    introHedge: `Listen omfatter kun ${BROWSE_COVERAGE.aiProgrammeCount} af ${BROWSE_COVERAGE.programmeCount} aktive 2026-udbud. Et lavere estimat betyder, at flere opgaver kan ændres eller understøttes af AI; det er ikke en prognose for ledighed eller uddannelsens værdi.`,
    metricLabel: "AI-robusthed",
    limit: 10,
    getValue: (p) => {
      const enriched = getEnrichedScores(p.udbud_titel, p.scores);
      const val = enriched.ai_resilience;
      return { display: `ca. ${roundAiScore(val)}/100`, numeric: val, raw: val };
    },
    sortOrder: "asc",
    filter: (p) => getEnrichedScores(p.udbud_titel, p.scores).ranking_eligible.ai,
  },
  "top-10-svaereste-adgangskvotienter": {
    slug: "top-10-svaereste-adgangskvotienter",
    title: "Høje adgangskvotienter ved optaget i 2026",
    seoTitle: "Høje adgangskvotienter i 2026",
    badge: "KOT-optaget 2026 · delvis dækning",
    description: "Eksempler på høje kvotienter ved optaget i 2026 blandt katalogets sikkert matchede uddannelser.",
    introHedge: "Listen dækker kun katalogets uddannelser med matchende KOT-nummer og navn, ikke hele det officielle optag. Kvotienter ændrer sig, og uddannelsens sværhedsgrad kan ikke udledes af dem. Kontrollér aktuelle krav hos uddannelsesstedet.",
    metricLabel: "Adgangskvotient",
    limit: 10,
    getValue: (p) => {
      const admission = getAdmission2026(p);
      const num = admission2026Threshold(admission);
      return { display: admission2026Label(admission), numeric: num ?? 0, raw: num };
    },
    sortOrder: "desc",
    filter: (p) => admission2026Threshold(getAdmission2026(p)) !== null,
    readerQuestions: [
      {
        question: "Er en høj adgangskvotient et fast adgangskrav?",
        answer: "Nej. Kvotienten viser den laveste registrerede Kvote 1-kvotient ved et bestemt optag og kan ændre sig fra år til år.",
      },
      {
        question: "Kan jeg søge gennem Kvote 2?",
        answer: "Ja, hvis uddannelsen tilbyder Kvote 2 og du opfylder kriterierne. Kontrollér altid frister og krav hos uddannelsesstedet og Optagelse.dk.",
      },
    ],
  },
  "top-10-letteste-adgangskvotienter": {
    slug: "top-10-letteste-adgangskvotienter",
    title: "Uddannelser hvor alle blev optaget i 2026",
    seoTitle: "Alle optaget på uddannelser i 2026",
    badge: "KOT-optaget 2026 · historiske statusser",
    description: "Eksempler på matchede uddannelser, hvor kilden oplyser, at alle blev optaget i 2026.",
    introHedge: "Dette er eksempler blandt sikkert matchede uddannelser, ikke en komplet liste. Ledige pladser refererer alene til optaget i 2026 og kan have ændret sig. Kontrollér aktuelle optagelsestal og adgangskrav hos uddannelsesstedet.",
    metricLabel: "Adgangskvotient",
    limit: 10,
    getValue: (p) => {
      const label = admission2026Label(getAdmission2026(p));
      return { display: label, numeric: 1, raw: label };
    },
    sortOrder: "asc",
    filter: (p) => { const admission = getAdmission2026(p); return admission.kind === "matched" && ["Alle optaget", "Alle optaget, ledige pladser"].includes(admission.record.kvote1_raw); },
    readerQuestions: [
      {
        question: "Betyder en manglende kvotient, at alle blev optaget?",
        answer: "Nej. Listen viser kun uddannelser, hvor den officielle kilde specifikt angiver alle optaget i 2026. Andre manglende kvotienter kan have en anden forklaring.",
      },
      {
        question: "Vil alle også blive optaget næste år?",
        answer: "Det kan ikke garanteres. Antal ansøgere og studiepladser ændrer sig, så kontrollér altid de aktuelle oplysninger.",
      },
    ],
  },
  "hoejest-loen-efter-uddannelse": {
    slug: "hoejest-loen-efter-uddannelse",
    title: "Højest løn efter uddannelse i Danmark (2026)",
    seoTitle: "Højest løn efter uddannelse (2026)",
    dataKind: "observed_register",
    badge: "UFM Uddannelseszoom · Observerede registertal",
    description:
      "Se hvilke danske uddannelser der giver højest startløn og løn efter 10 år i UFM Uddannelseszoom 2026 — inkl. Kvote 1-krav.",
    introHedge:
      "Rangeringen bygger på observerede medianlønninger (inkl. pension) for nyuddannede fra Uddannelses- og Forskningsstyrelsens Uddannelseszoom (19. juni 2026, UFM/DST) for aktive KOT 2026-udbud med mindst 20 personer i løndatagrundlaget. Hvor bachelorer typisk fortsætter på en bestemt kandidat, vises kandidatens observerede løn tydeligt markeret som 'via kandidat'.",
    metricLabel: "Startløn / md.",
    limit: 20,
    getValue: (p) => {
      const outcomes = resolveUddannelseszoomOutcomes(getUddannelseszoomByKot(p.kot_nr));
      const pay = outcomes?.payNyudd ?? null;
      return {
        display: formatDkk(pay),
        numeric: pay ?? 0,
        raw: pay,
        tieBreaker: outcomes?.pay10Aar ?? outcomes?.payNyuddN ?? 0,
        secondaryLabel: buildObservedSecondaryLabel({
          pay10Aar: outcomes?.pay10Aar,
          unempNyuddPct: outcomes?.unempNyuddPct,
          outcomeIsKandidat: outcomes?.outcomeIsKandidat,
          kandidatTitle: outcomes?.kandidatTitle,
          includeUnemp: true,
        }),
        details: {
          payNyudd: outcomes?.payNyudd,
          pay10Aar: outcomes?.pay10Aar,
          unempNyuddPct: outcomes?.unempNyuddPct,
          afbrudPct: outcomes?.afbrudPct,
          cohortN: outcomes?.payNyuddN,
          outcomeIsKandidat: outcomes?.outcomeIsKandidat,
          kandidatTitle: outcomes?.kandidatTitle,
        },
      };
    },
    sortOrder: "desc",
    filter: (p) => {
      const admission = getAdmission2026(p);
      if (admission.kind !== "matched" || isExcludedAdmissionStatus(admission.record.kvote1_raw)) {
        return false;
      }
      const outcomes = resolveUddannelseszoomOutcomes(getUddannelseszoomByKot(p.kot_nr));
      return Boolean(
        outcomes &&
          outcomes.payNyudd !== null &&
          (outcomes.payNyuddN === null || outcomes.payNyuddN >= 20),
      );
    },
    readerQuestions: [
      {
        question: "Hvad dækker månedslønnen i Uddannelseszoom?",
        answer:
          "Uddannelseszoom opgør bruttomånedsløn inkl. arbejdsgiverbetalt pension for fuldtidsbeskæftigede nyuddannede (ca. 1–2 år efter endt uddannelse) baseret på registerdata fra Danmarks Statistik.",
      },
      {
        question: "Hvorfor står der 'via kandidat' ved nogle bacheloruddannelser?",
        answer:
          "På universitetsbachelorer går langt de fleste studerende direkte videre på en kandidatuddannelse. Når Uddannelseszoom ikke har særskilt løn for bacheloren alene, viser vi udfaldet for den hyppigste kandidatoverbygning fra UFM's officielle kobling.",
      },
      {
        question: "Er startløn og 10-års løn altid ensartet udviklet?",
        answer:
          "Nej. Nogle fag starter højt (f.eks. sundhedsfag eller professionsbachelorer), mens finans, jura, økonomi og ingeniørfag ofte vokser markant frem mod 10 år efter dimission.",
      },
    ],
  },
  "hoejest-loen-med-lavt-snit": {
    slug: "hoejest-loen-med-lavt-snit",
    title: "Højest løn med lavt snit eller Alle optaget (2026)",
    seoTitle: "Højest løn med lavt snit (2026)",
    dataKind: "observed_register",
    badge: "KOT 2026 + Uddannelseszoom · Observerede tal",
    description:
      "Se de uddannelser med højest startløn i 2026, hvor alle blev optaget eller Kvote 1-snittet lå på højst 7,0. Observerede UFM/DST-tal.",
    introHedge:
      "Listen kombinerer KOT 2026-udbud med 'Alle optaget' eller en Kvote 1-kvotient på højst 7,0 med observerede løntal fra Uddannelseszoom (juni 2026, n >= 20). Husk, at 'Alle optaget' stadig forudsætter, at du opfylder uddannelsens specifikke fagkrav.",
    metricLabel: "Startløn / md.",
    limit: 20,
    getValue: (p) => {
      const outcomes = resolveUddannelseszoomOutcomes(getUddannelseszoomByKot(p.kot_nr));
      const pay = outcomes?.payNyudd ?? null;
      return {
        display: formatDkk(pay),
        numeric: pay ?? 0,
        raw: pay,
        tieBreaker: outcomes?.pay10Aar ?? outcomes?.payNyuddN ?? 0,
        secondaryLabel: buildObservedSecondaryLabel({
          pay10Aar: outcomes?.pay10Aar,
          unempNyuddPct: outcomes?.unempNyuddPct,
          outcomeIsKandidat: outcomes?.outcomeIsKandidat,
          kandidatTitle: outcomes?.kandidatTitle,
          includeUnemp: true,
        }),
        details: {
          payNyudd: outcomes?.payNyudd,
          pay10Aar: outcomes?.pay10Aar,
          unempNyuddPct: outcomes?.unempNyuddPct,
          afbrudPct: outcomes?.afbrudPct,
          cohortN: outcomes?.payNyuddN,
          outcomeIsKandidat: outcomes?.outcomeIsKandidat,
          kandidatTitle: outcomes?.kandidatTitle,
        },
      };
    },
    sortOrder: "desc",
    filter: (p) => {
      const admission = getAdmission2026(p);
      if (admission.kind !== "matched" || isExcludedAdmissionStatus(admission.record.kvote1_raw)) {
        return false;
      }
      const threshold = admission2026Threshold(admission);
      const isLowGpaOrAllAdmitted =
        (threshold === null && /alle optaget/i.test(admission.record.kvote1_raw)) ||
        (threshold !== null && threshold <= 7.0);
      if (!isLowGpaOrAllAdmitted) return false;
      const outcomes = resolveUddannelseszoomOutcomes(getUddannelseszoomByKot(p.kot_nr));
      return Boolean(
        outcomes &&
          outcomes.payNyudd !== null &&
          (outcomes.payNyuddN === null || outcomes.payNyuddN >= 20),
      );
    },
    readerQuestions: [
      {
        question: "Betyder 'Alle optaget', at alle kan komme ind uden adgangskrav?",
        answer:
          "Nej. 'Alle optaget' betyder alene, at alle kvalificerede ansøgere fik plads i 2026. På f.eks. datalogi og ingeniøruddannelser kræves stadig adgangsgivende eksamen og specifikke fagniveauer som Matematik A.",
      },
      {
        question: "Hvorfor indgår f.eks. Maskinmester ikke her, selvom lønnen er høj?",
        answer:
          "Maskinmesteruddannelsen optager typisk med status 'Uden for kvotesystem' i KOT 2026 og har derfor ikke en Kvote 1- eller 'Alle optaget'-status. Du finder Maskinmester på den generelle lønliste og på /fag/maskinmester.",
      },
      {
        question: "Kan snittet stige næste år på uddannelser med 'Alle optaget'?",
        answer:
          "Ja. Hvis flere søger ind eller antallet af studiepladser falder, kan der igen opstå en karaktergrænse ved næste optag.",
      },
    ],
  },
  "lavest-ledighed-uddannelser": {
    slug: "lavest-ledighed-uddannelser",
    title: "Uddannelser med lavest dimittendledighed (2026)",
    seoTitle: "Uddannelser med lavest ledighed 2026",
    dataKind: "observed_register",
    badge: "UFM Uddannelseszoom · Observerede registertal",
    description:
      "Se danske uddannelser med lavest registreret dimittendledighed i Uddannelseszoom 2026 (mindst 30 dimittender), inkl. startløn og Kvote 1.",
    introHedge:
      "Viser observeret dimittendledighed (4.–7. kvartal efter endt uddannelse) fra Uddannelseszoom (juni 2026) for aktive KOT 2026-udbud med mindst 30 dimittender i opgørelsen. Ved ens ledighedsprocent er listen sorteret efter højeste registrerede startløn og datagrundlag.",
    metricLabel: "Dimittendledighed",
    limit: 20,
    getValue: (p) => {
      const outcomes = resolveUddannelseszoomOutcomes(getUddannelseszoomByKot(p.kot_nr));
      const unemp = outcomes?.unempNyuddPct ?? null;
      return {
        display: formatPct(unemp),
        numeric: unemp ?? 999,
        raw: unemp,
        tieBreaker: outcomes?.payNyudd ?? outcomes?.unempNyuddN ?? 0,
        secondaryLabel: buildObservedSecondaryLabel({
          payNyudd: outcomes?.payNyudd,
          cohortN: outcomes?.unempNyuddN,
          outcomeIsKandidat: outcomes?.outcomeIsKandidat,
          kandidatTitle: outcomes?.kandidatTitle,
          includePay: true,
          includeCohortN: true,
        }),
        details: {
          payNyudd: outcomes?.payNyudd,
          pay10Aar: outcomes?.pay10Aar,
          unempNyuddPct: outcomes?.unempNyuddPct,
          afbrudPct: outcomes?.afbrudPct,
          cohortN: outcomes?.unempNyuddN,
          outcomeIsKandidat: outcomes?.outcomeIsKandidat,
          kandidatTitle: outcomes?.kandidatTitle,
        },
      };
    },
    sortOrder: "asc",
    filter: (p) => {
      const admission = getAdmission2026(p);
      if (admission.kind !== "matched" || isExcludedAdmissionStatus(admission.record.kvote1_raw)) {
        return false;
      }
      const outcomes = resolveUddannelseszoomOutcomes(getUddannelseszoomByKot(p.kot_nr));
      return Boolean(
        outcomes &&
          outcomes.unempNyuddPct !== null &&
          outcomes.unempNyuddN !== null &&
          outcomes.unempNyuddN >= 30,
      );
    },
    readerQuestions: [
      {
        question: "Hvordan måles dimittendledighed i Uddannelseszoom?",
        answer:
          "UFM og Danmarks Statistik måler andelen af dimittender uden videreuddannelse, som er registreret som bruttoledige i 4.–7. kvartal efter dimission.",
      },
      {
        question: "Hvorfor er der krav om mindst 30 dimittender (n >= 30)?",
        answer:
          "Små hold kan give meget store udsving på få personer. En minimumsgrænse på 30 personer forhindrer, at tilfældige enkeltårsudsving dominerer toplisten.",
      },
      {
        question: "Hvad betyder 'via kandidat' ved universitetsbachelorer?",
        answer:
          "Fordi de fleste universitetsbachelorer læser videre, opgør vi overgangen til den hyppigste officielle kandidatuddannelse, når bacheloren ikke har selvstændig dimittendledighed.",
      },
    ],
  },
  "hoejest-frafald-uddannelser": {
    slug: "hoejest-frafald-uddannelser",
    title: "Uddannelser med højest 1.-års frafald (2026)",
    seoTitle: "Uddannelser med højest frafald 2026",
    dataKind: "observed_register",
    badge: "UFM Uddannelseszoom · Observerede registertal",
    description:
      "Se hvilke videregående uddannelser i Danmark der har højest registreret 1.-års frafald i Uddannelseszoom 2026 (n >= 30), inkl. Kvote 1-snit.",
    introHedge:
      "Viser andelen af studerende, der afbryder uddannelsen i løbet af det første studieår, fra Uddannelseszoom (juni 2026) blandt aktive KOT 2026-udbud med mindst 30 studerende i opgørelsen. Højt 1.-års frafald omfatter også studerende, der skifter til et andet studie.",
    metricLabel: "1.-års frafald",
    limit: 20,
    getValue: (p) => {
      const outcomes = resolveUddannelseszoomOutcomes(getUddannelseszoomByKot(p.kot_nr));
      const afbrud = outcomes?.afbrudPct ?? null;
      return {
        display: formatPct(afbrud),
        numeric: afbrud ?? 0,
        raw: afbrud,
        tieBreaker: outcomes?.afbrudN ?? 0,
        secondaryLabel: buildObservedSecondaryLabel({
          payNyudd: outcomes?.payNyudd,
          cohortN: outcomes?.afbrudN,
          includePay: true,
          includeCohortN: true,
        }),
        details: {
          payNyudd: outcomes?.payNyudd,
          pay10Aar: outcomes?.pay10Aar,
          unempNyuddPct: outcomes?.unempNyuddPct,
          afbrudPct: outcomes?.afbrudPct,
          cohortN: outcomes?.afbrudN,
          outcomeIsKandidat: outcomes?.outcomeIsKandidat,
          kandidatTitle: outcomes?.kandidatTitle,
        },
      };
    },
    sortOrder: "desc",
    filter: (p) => {
      const admission = getAdmission2026(p);
      if (admission.kind !== "matched" || isExcludedAdmissionStatus(admission.record.kvote1_raw)) {
        return false;
      }
      const outcomes = resolveUddannelseszoomOutcomes(getUddannelseszoomByKot(p.kot_nr));
      return Boolean(
        outcomes &&
          outcomes.afbrudPct !== null &&
          outcomes.afbrudN !== null &&
          outcomes.afbrudN >= 30,
      );
    },
    readerQuestions: [
      {
        question: "Betyder højt 1.-års frafald, at folk dropper ud af uddannelsessystemet?",
        answer:
          "Ikke nødvendigvis. En væsentlig del af 1.-års frafald i Danmark skyldes omvalg, hvor studerende skifter til en anden uddannelse efter at have prøvet studiet.",
      },
      {
        question: "Hvorfor er der krav om mindst 30 studerende (n >= 30)?",
        answer:
          "På meget små optag kan få personers studieskift give høje procenter. Grænsen på n >= 30 sikrer et mere robust datagrundlag.",
      },
      {
        question: "Hvordan kan jeg vurdere studiemiljø og arbejdsbyrde før ansøgning?",
        answer:
          "Klik ind på den enkelte uddannelsesprofil for at se studerendes egne vurderinger af fagligt og socialt miljø, studieforbrug i timer pr. uge og andelen med studiejob.",
      },
    ],
  },
};

export interface ListResultItem {
  program: ProgramItem;
  rank: number;
  valueDisplay: string;
  numeric: number;
  secondaryLabel?: string;
  details?: ListItemDetails;
}

function compareListItems(
  a: { program: ProgramItem; numeric: number; tieBreaker: number },
  b: { program: ProgramItem; numeric: number; tieBreaker: number },
  sortOrder: "asc" | "desc",
): number {
  if (a.numeric !== b.numeric) {
    return sortOrder === "desc" ? b.numeric - a.numeric : a.numeric - b.numeric;
  }
  if (a.tieBreaker !== b.tieBreaker) {
    return b.tieBreaker - a.tieBreaker;
  }
  const kvA = admission2026Threshold(getAdmission2026(a.program)) ?? -1;
  const kvB = admission2026Threshold(getAdmission2026(b.program)) ?? -1;
  if (kvA !== kvB) {
    return kvB - kvA;
  }
  return String(a.program.udbud_titel || "").localeCompare(
    String(b.program.udbud_titel || ""),
    "da",
  );
}

export function getListData(slug: string): { config: ListConfig; items: ListResultItem[] } | null {
  const config = LIST_CONFIGS[slug];
  if (!config) return null;

  const catalog = (getAllPrograms() as unknown as ProgramItem[]).filter(
    (program) => getAdmission2026(program).kind === "matched",
  );
  const candidates = config.filter ? catalog.filter(config.filter) : catalog;
  const scored = candidates.map((prog) => {
    const val = config.getValue(prog);
    return {
      program: prog,
      valueDisplay: val.display,
      numeric: val.numeric,
      secondaryLabel: val.secondaryLabel,
      tieBreaker: val.tieBreaker ?? 0,
      details: val.details,
    };
  });

  scored.sort((a, b) => compareListItems(a, b, config.sortOrder));

  const seen = new Map<string, (typeof scored)[0]>();
  for (const item of scored) {
    const key = normalizeProgramName(item.program.udbud_titel);
    const existing = seen.get(key);
    if (!existing || compareListItems(item, existing, config.sortOrder) < 0) {
      seen.set(key, item);
    }
  }

  const deduplicated = Array.from(seen.values()).sort((a, b) =>
    compareListItems(a, b, config.sortOrder),
  );

  const items: ListResultItem[] = deduplicated.slice(0, config.limit).map((item, index) => ({
    program: item.program,
    rank: index + 1,
    valueDisplay: item.valueDisplay,
    numeric: item.numeric,
    secondaryLabel: item.secondaryLabel,
    details: item.details,
  }));

  return { config, items };
}
