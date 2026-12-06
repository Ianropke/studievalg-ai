import type { Admission2026 } from "./admissions2026";
import type { CatalogProgramItem } from "./slugUtils";
import { stripStudyStart } from "./seoHelpers";
import kotHistorySnapshot from "../data/kot_history_2022_2023.json";

type KotYearRecord = {
  title: string;
  kvote1_raw: string;
  threshold: number | null;
  standby_raw: string | null;
};

type KotHistoryEntry = {
  y2022?: KotYearRecord;
  y2023?: KotYearRecord;
};

const KOT_HISTORY = kotHistorySnapshot.records as Record<string, KotHistoryEntry>;
const normalizeTitle = (value: string) =>
  value.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();

export interface AdmissionHistoryPoint {
  year: number;
  label: string;
  numeric: number | null;
  source: "kot2026" | "archive";
  standby?: string | null;
}

export interface AdmissionsHistorySummary {
  points: AdmissionHistoryPoint[];
  deltaFrom2025: number | null;
  deltaLabel: string | null;
  standby2026: string | null;
}

function parseHistoricalValue(raw: unknown): { label: string; numeric: number | null } | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return {
      label: raw.toLocaleString("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
      numeric: raw,
    };
  }
  const str = String(raw).trim();
  if (!str || str === "-" || str === "–" || /nye 2026 tal/i.test(str)) return null;
  const numCandidate = Number(str.replace(",", "."));
  if (Number.isFinite(numCandidate) && numCandidate > 0 && numCandidate <= 13) {
    return {
      label: numCandidate.toLocaleString("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
      numeric: numCandidate,
    };
  }
  return { label: str, numeric: null };
}

export function buildAdmissionsHistory(
  prog: CatalogProgramItem,
  admission2026: Admission2026,
): AdmissionsHistorySummary {
  const points: AdmissionHistoryPoint[] = [];

  const parsed2019 = parseHistoricalValue(prog.kvotient_2019);
  if (parsed2019) {
    points.push({
      year: 2019,
      label: parsed2019.label,
      numeric: parsed2019.numeric,
      source: "archive",
    });
  }

  const kotNr = String(prog.kot_nr ?? "");
  const titleNorm = normalizeTitle(String(prog.udbud_titel ?? ""));
  const histEntry = KOT_HISTORY[kotNr];
  for (const [year, key] of [
    [2022, "y2022"],
    [2023, "y2023"],
  ] as const) {
    const rec = histEntry?.[key];
    if (rec && titleNorm && normalizeTitle(rec.title) === titleNorm) {
      points.push({
        year,
        label:
          rec.threshold !== null
            ? rec.threshold.toLocaleString("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 })
            : rec.kvote1_raw,
        numeric: rec.threshold,
        source: "archive",
        standby: rec.standby_raw,
      });
    }
  }

  for (const { year, key } of [
    { year: 2024, key: "kvotient_2024" },
    { year: 2025, key: "kvotient_2025" },
  ]) {
    const parsed = parseHistoricalValue(prog[key]);
    if (parsed) {
      points.push({
        year,
        label: parsed.label,
        numeric: parsed.numeric,
        source: "archive",
      });
    }
  }

  let standby2026: string | null = null;
  if (admission2026.kind === "matched") {
    const rec = admission2026.record;
    const rawStandby = rec.standby_raw ? String(rec.standby_raw).trim() : "";
    if (rawStandby && rawStandby !== "-" && rawStandby !== "–") {
      standby2026 = rawStandby;
    }
    points.push({
      year: 2026,
      label:
        rec.threshold !== null
          ? rec.threshold.toLocaleString("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 })
          : rec.kvote1_raw,
      numeric: rec.threshold,
      source: "kot2026",
      standby: standby2026,
    });
  }

  const p2025 = points.find((p) => p.year === 2025);
  const p2026 = points.find((p) => p.year === 2026);
  let deltaFrom2025: number | null = null;
  let deltaLabel: string | null = null;

  if (
    p2025?.numeric !== null &&
    p2025?.numeric !== undefined &&
    p2026?.numeric !== null &&
    p2026?.numeric !== undefined
  ) {
    deltaFrom2025 = Math.round((p2026.numeric - p2025.numeric) * 10) / 10;
    if (deltaFrom2025 === 0) {
      deltaLabel = "Uændret fra 2025 til 2026";
    } else if (deltaFrom2025 > 0) {
      deltaLabel = `+${deltaFrom2025.toLocaleString("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} point fra 2025 (${p2025.label}) til 2026 (${p2026.label})`;
    } else {
      deltaLabel = `${deltaFrom2025.toLocaleString("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} point fra 2025 (${p2025.label}) til 2026 (${p2026.label})`;
    }
  }

  return { points, deltaFrom2025, deltaLabel, standby2026 };
}

export interface ProgramFaqItem {
  question: string;
  answer: string;
}

export function buildProgramFaq(params: {
  title: string;
  institution: string;
  kvotientLabel: string;
  history: AdmissionsHistorySummary;
  relatedCount: number;
  relatedInstitutions: string[];
  aiEligible: boolean;
  aiBandLabel?: string;
  roundedAiScore?: number;
  observedPayDkk?: number | null;
  observedUnemploymentPct?: number | null;
  observedOutcomeIsKandidat?: boolean;
  observedKandidatTitle?: string | null;
}): ProgramFaqItem[] {
  const {
    title,
    institution,
    kvotientLabel,
    history,
    relatedCount,
    relatedInstitutions,
    aiEligible,
    aiBandLabel,
    roundedAiScore,
    observedPayDkk,
    observedUnemploymentPct,
    observedOutcomeIsKandidat,
    observedKandidatTitle,
  } = params;
  const cleanTitle = stripStudyStart(title);

  const standbySentence = history.standby2026
    ? ` Standby-kvotienten i 2026 var ${history.standby2026}.`
    : "";

  const q1: ProgramFaqItem = {
    question: `Hvad var adgangskvotienten for ${cleanTitle} i 2026?`,
    answer: `Ved optaget i 2026 var Kvote 1-statussen for ${cleanTitle} ved ${institution}: ${kvotientLabel}.${standbySentence} En historisk kvotient er ikke et fast krav eller en garanti for næste optag; kontrollér altid aktuelle fagkrav og frister hos uddannelsesstedet og UddannelsesGuiden.`,
  };

  const q2: ProgramFaqItem = history.deltaLabel
    ? {
        question: `Hvordan har adgangskvotienten for ${cleanTitle} udviklet sig?`,
        answer: `Fra 2025 til 2026 ændrede Kvote 1-kvotienten sig med ${history.deltaLabel.toLowerCase()}. Kvotienter svinger fra år til år med ansøgertal og studiepladser, og hvis dit snit ligger under Kvote 1-kvotienten, kan du undersøge Kvote 2 eller beslægtede uddannelser.`,
      }
    : {
        question: `Kan jeg søge ${cleanTitle}, hvis mit snit ligger under kvotienten?`,
        answer: `Ja, mange videregående uddannelser tilbyder Kvote 2, hvor uddannelsesstedet vurderer ansøgere på f.eks. optagelsesprøve, motiveret ansøgning eller relevant erfaring. Tjek de konkrete Kvote 2-kriterier og ansøgningsfrister hos ${institution}.`,
      };

  const uniqueOtherInsts = [...new Set(relatedInstitutions)].slice(0, 3);
  const q3: ProgramFaqItem =
    relatedCount > 0
      ? {
          question: `Hvor ellers kan man læse ${cleanTitle.split(",")[0]} i Danmark?`,
          answer: `I 2026-kataloget findes der ${relatedCount} ${relatedCount === 1 ? "andet aktivt udbud" : "andre aktive udbud"} inden for samme uddannelsesfamilie${uniqueOtherInsts.length > 0 ? ` — blandt andet ved ${uniqueOtherInsts.join(", ")}` : ""}. Du kan sammenligne dem side om side i sammenligningsværktøjet.`,
        }
      : {
          question: `Hvordan skal AI-perspektivet for ${cleanTitle} forstås?`,
          answer: aiEligible && aiBandLabel && roundedAiScore !== undefined
            ? `Uddannelsen har modelestimatet "${aiBandLabel}" (ca. ${roundedAiScore}/100) baseret på O*NET 31.0-opgavedata. Estimatet viser, hvordan arbejdsopgaver kan møde AI, og er ikke en prognose for ledighed eller jobmuligheder.`
            : `Der er endnu ikke en dokumenteret O*NET 31.0-kobling for denne uddannelse, og derfor vises der ikke et AI-estimat. Brug fagligt indhold, studieordning og studievejledning som dit primære beslutningsgrundlag.`,
        };

  const items: ProgramFaqItem[] = [q1, q2, q3];
  if (
    (observedPayDkk !== null && observedPayDkk !== undefined) ||
    (observedUnemploymentPct !== null && observedUnemploymentPct !== undefined)
  ) {
    const parts: string[] = [];
    if (observedPayDkk !== null && observedPayDkk !== undefined) {
      parts.push(`median månedsløn for nyuddannede på ${observedPayDkk.toLocaleString("da-DK")} kr. før skat inkl. pension`);
    }
    if (observedUnemploymentPct !== null && observedUnemploymentPct !== undefined) {
      parts.push(`dimittendledighed på ${observedUnemploymentPct}%`);
    }
    const levelPrefix = observedOutcomeIsKandidat
      ? `For den hyppigste kandidatoverbygning (${observedKandidatTitle || cleanTitle}) viser registertal fra Uddannelseszoom`
      : `For ${cleanTitle} ved ${institution} viser registertal fra Uddannelseszoom`;
    items.push({
      question: `Hvad er løn og ledighed efter ${cleanTitle.split(",")[0]}?`,
      answer: `${levelPrefix} (UFM/Danmarks Statistik) en ${parts.join(" og ")}. Tallene bygger på tidligere årgange og er ikke en garanti for fremtidige løn- eller jobvilkår.`,
    });
  }

  return items;
}
