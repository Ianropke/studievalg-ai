export type InterestArea =
  | "sundhed"
  | "it_teknik"
  | "oekonomi_business"
  | "samfund_jura"
  | "mennesker_undervisning"
  | "natur_klima_design";

export type RegionPref = "all" | "hovedstaden" | "midt_nord" | "syddanmark" | "sjaelland";

export type GpaBracket = "all" | "alle_optaget" | "under_7" | "7_to_9" | "over_9";

export type PriorityFocus = "balanced" | "high_pay" | "low_unemp" | "low_dropout";

export interface QuizAnswers {
  interest: InterestArea;
  region: RegionPref;
  gpa: GpaBracket;
  priority: PriorityFocus;
}

export interface CompactProgramRecord {
  kotNr: string;
  slug: string;
  title: string;
  shortTitle: string;
  institution: string;
  city: string;
  kvLabel: string;
  threshold: number | null;
  allAdmitted: boolean;
  payNyudd: number | null;
  pay10Aar: number | null;
  unempNyuddPct: number | null;
  afbrudPct: number | null;
  outcomeIsKandidat: boolean;
  aiScore: number | null;
  interestArea: InterestArea;
  region: Exclude<RegionPref, "all">;
}

export interface QuizMatch {
  program: CompactProgramRecord;
  matchScore: number;
  reasons: string[];
}

export function classifyInterestArea(title: string, discoTitle?: string): InterestArea {
  const text = `${title} ${discoTitle ?? ""}`.toLowerCase();
  if (/medicin|sygepleje|odontologi|tandlæge|jordemoder|fysioterap|ergoterap|bioanalyt|radiograf|farmaci|sundhed|veterinær|ernæring|optometr|tandpleje|tandteknik/.test(text)) {
    return "sundhed";
  }
  if (/datalogi|software|datamatiker|computer|ingeniør|maskinmester|it-|webudvikl|cybersikkerhed|kunstig intelligens|elektronik|mekanik|robot|fysik|matematik|data science|dataanal/.test(text)) {
    return "it_teknik";
  }
  if (/erhvervsøkonomi|\bha\b|økonomi|finans|bank|revision|marketing|salg|business|international|shipping|logistik|supply|handel|serviceøkonom|markedsføring/.test(text)) {
    return "oekonomi_business";
  }
  if (/jura|jurist|statskundskab|politik|samfund|sociologi|kriminologi|offentlig|administration|historie|journalistik|kommunikation|europæisk|antropologi|etnologi/.test(text)) {
    return "samfund_jura";
  }
  if (/pædagog|lærer|psykologi|socialrådgiver|fritid|musikterapi|teologi|filosofi|pædagogik|vejledning|didaktik/.test(text)) {
    return "mennesker_undervisning";
  }
  return "natur_klima_design";
}

export function classifyRegion(city: string, institution: string): Exclude<RegionPref, "all"> {
  const text = `${city} ${institution}`.toLowerCase();
  if (/københavn|frederiksberg|lyngby|ballerup|herlev|hillerød|helsingør|bornholm|rønne|glostrup|valby|amager|nørrebro|københavns universitet|cbs|itu|dtu/.test(text)) {
    return "hovedstaden";
  }
  if (/aarhus|aalborg|viborg|randers|herning|horsens|silkeborg|holstebro|hjørring|skive|thisted|ikast|grenaa/.test(text)) {
    return "midt_nord";
  }
  if (/odense|esbjerg|kolding|sønderborg|vejle|svendborg|aabenraa|haderslev|tønder|fredericia|ribe|jelling/.test(text)) {
    return "syddanmark";
  }
  return "sjaelland";
}

function matchesGpaBracket(record: CompactProgramRecord, bracket: GpaBracket): boolean {
  if (bracket === "all") return true;
  if (bracket === "alle_optaget") return record.allAdmitted;
  if (bracket === "under_7") return record.allAdmitted || (record.threshold !== null && record.threshold <= 7.0);
  if (bracket === "7_to_9") return record.allAdmitted || (record.threshold !== null && record.threshold <= 9.2);
  return true;
}

export function scoreQuizMatches(
  records: readonly CompactProgramRecord[],
  answers: QuizAnswers,
  limit = 4,
): QuizMatch[] {
  const seenTitles = new Set<string>();
  const scored: QuizMatch[] = [];

  for (const record of records) {
    if (record.interestArea !== answers.interest) continue;
    if (answers.region !== "all" && record.region !== answers.region) continue;
    if (!matchesGpaBracket(record, answers.gpa)) continue;

    let score = 50;
    const reasons: string[] = [];

    if (record.payNyudd !== null) {
      if (answers.priority === "high_pay") {
        score += Math.min(35, Math.max(0, (record.payNyudd - 25000) / 800));
        if (record.payNyudd >= 40000) reasons.push(`Stærk startløn (${record.payNyudd.toLocaleString("da-DK")} kr.)`);
      } else {
        score += Math.min(10, Math.max(0, (record.payNyudd - 28000) / 2500));
      }
    }

    if (record.unempNyuddPct !== null) {
      if (answers.priority === "low_unemp") {
        score += Math.max(0, 35 - record.unempNyuddPct * 2.5);
        if (record.unempNyuddPct <= 5) reasons.push(`Lav ledighed (${record.unempNyuddPct}%)`);
      } else {
        score += Math.max(0, 10 - record.unempNyuddPct * 0.7);
      }
    }

    if (record.afbrudPct !== null) {
      if (answers.priority === "low_dropout") {
        score += Math.max(0, 35 - record.afbrudPct * 1.1);
        if (record.afbrudPct <= 14) reasons.push(`Lavt frafald (${record.afbrudPct}%)`);
      } else {
        score += Math.max(0, 8 - record.afbrudPct * 0.25);
      }
    }

    if (record.allAdmitted) {
      score += 4;
      reasons.push("Alle optaget i 2026");
    } else if (record.threshold !== null) {
      reasons.push(`Kvote 1 i 2026: ${record.kvLabel}`);
    }

    if (record.payNyudd !== null && record.unempNyuddPct !== null && record.afbrudPct !== null) {
      score += 6; // slight preference for richer verified register data
    }

    scored.push({ program: record, matchScore: score, reasons: reasons.slice(0, 2) });
  }

  // Fallback if region/GPA combo is too narrow: relax region first
  if (scored.length === 0 && answers.region !== "all") {
    return scoreQuizMatches(records, { ...answers, region: "all" }, limit);
  }
  if (scored.length === 0 && answers.gpa !== "all") {
    return scoreQuizMatches(records, { ...answers, gpa: "all" }, limit);
  }

  scored.sort((a, b) => b.matchScore - a.matchScore || a.program.shortTitle.localeCompare(b.program.shortTitle, "da"));

  const unique: QuizMatch[] = [];
  for (const item of scored) {
    const key = item.program.shortTitle.toLowerCase().trim();
    if (seenTitles.has(key)) continue;
    seenTitles.add(key);
    unique.push(item);
    if (unique.length >= limit) break;
  }
  return unique;
}
