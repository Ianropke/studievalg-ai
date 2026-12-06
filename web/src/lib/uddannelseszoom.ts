import fs from "node:fs";
import path from "node:path";

export interface UddannelseszoomShareItem {
  navn: string;
  pct: number;
}

export interface UddannelseszoomFirstJobItem {
  vej: string;
  pct: number;
}

export interface UddannelseszoomKandidatOutcome {
  titel: string;
  inst: string;
  overgang_pct: number | null;
  maanedloen_nyudd: number | null;
  maanedloen_nyudd_p25: number | null;
  maanedloen_nyudd_p75: number | null;
  maanedloen_nyudd_periode: string | null;
  maanedloen_nyudd_n: number | null;
  ledighed_nyudd_pct: number | null;
  ledighed_nyudd_periode: string | null;
  ledighed_nyudd_n: number | null;
  maanedloen_10aar: number | null;
  ledighed_10aar_pct: number | null;
  privat_sektor_pct: number | null;
  ruster_til_job_likert: number | null;
  brancher: UddannelseszoomShareItem[];
  foerstejob: UddannelseszoomFirstJobItem[];
}

export interface UddannelseszoomRecord {
  udd6: string | null;
  titel_uz: string;
  kategori: string | null;
  ug_url: string | null;
  kommune: string | null;
  match_method: string;
  afbrud_pct: number | null;
  afbrud_periode: string | null;
  afbrud_n: number | null;
  ledighed_nyudd_pct: number | null;
  ledighed_nyudd_periode: string | null;
  ledighed_nyudd_n: number | null;
  maanedloen_nyudd: number | null;
  maanedloen_nyudd_p25: number | null;
  maanedloen_nyudd_p75: number | null;
  maanedloen_nyudd_periode: string | null;
  maanedloen_nyudd_n: number | null;
  ledighed_10aar_pct: number | null;
  ledighed_10aar_periode: string | null;
  maanedloen_10aar: number | null;
  maanedloen_10aar_p25: number | null;
  maanedloen_10aar_p75: number | null;
  maanedloen_10aar_periode: string | null;
  tidsforbrug_timer: number | null;
  studiejob_pct: number | null;
  praktik_pct: number | null;
  fagligmiljo_likert: number | null;
  socialtmiljo_likert: number | null;
  tilpas_likert: number | null;
  ruster_til_job_likert: number | null;
  privat_sektor_pct: number | null;
  brancher: UddannelseszoomShareItem[];
  foerstejob: UddannelseszoomFirstJobItem[];
  hyppigste_kandidater: UddannelseszoomShareItem[];
  kandidat_udfald: UddannelseszoomKandidatOutcome | null;
}

interface UddannelseszoomSnapshot {
  dataset_date: string;
  documentation_url: string;
  matched_count: number;
  total_kot2026_count: number;
  records: Record<string, UddannelseszoomRecord>;
}

let cachedSnapshot: UddannelseszoomSnapshot | null = null;

function loadUddannelseszoom(): UddannelseszoomSnapshot {
  if (cachedSnapshot) return cachedSnapshot;
  const filePath = path.join(process.cwd(), "src", "data", "uddannelseszoom2026.json");
  cachedSnapshot = JSON.parse(fs.readFileSync(filePath, "utf8")) as UddannelseszoomSnapshot;
  return cachedSnapshot;
}

export function getUddannelseszoomByKot(kotNr: string | number | null | undefined): UddannelseszoomRecord | null {
  if (kotNr === null || kotNr === undefined) return null;
  const key = String(kotNr).trim();
  if (!key) return null;
  return loadUddannelseszoom().records[key] ?? null;
}

export interface ResolvedUddannelseszoomOutcomes {
  outcomeIsKandidat: boolean;
  payNyudd: number | null;
  payNyuddN: number | null;
  pay10Aar: number | null;
  unempNyuddPct: number | null;
  unempNyuddN: number | null;
  afbrudPct: number | null;
  afbrudN: number | null;
  kandidatTitle: string | null;
  kandidatOvergangPct: number | null;
}

export function resolveUddannelseszoomOutcomes(
  uz: UddannelseszoomRecord | null | undefined,
): ResolvedUddannelseszoomOutcomes | null {
  if (!uz) return null;

  const ownHasPayOrUnemp = uz.maanedloen_nyudd !== null || uz.ledighed_nyudd_pct !== null;
  const kand = uz.kandidat_udfald;
  const outcomeIsKandidat = Boolean(
    !ownHasPayOrUnemp &&
      kand &&
      (kand.maanedloen_nyudd !== null || kand.ledighed_nyudd_pct !== null),
  );

  const payNyudd = uz.maanedloen_nyudd ?? (outcomeIsKandidat ? kand?.maanedloen_nyudd ?? null : null);
  const payNyuddN =
    uz.maanedloen_nyudd !== null
      ? uz.maanedloen_nyudd_n
      : outcomeIsKandidat
        ? kand?.maanedloen_nyudd_n ?? null
        : null;
  const pay10Aar = uz.maanedloen_10aar ?? (outcomeIsKandidat ? kand?.maanedloen_10aar ?? null : null);

  const unempNyuddPct =
    uz.ledighed_nyudd_pct ?? (outcomeIsKandidat ? kand?.ledighed_nyudd_pct ?? null : null);
  const unempNyuddN =
    uz.ledighed_nyudd_pct !== null
      ? uz.ledighed_nyudd_n
      : outcomeIsKandidat
        ? kand?.ledighed_nyudd_n ?? null
        : null;

  return {
    outcomeIsKandidat,
    payNyudd,
    payNyuddN,
    pay10Aar,
    unempNyuddPct,
    unempNyuddN,
    afbrudPct: uz.afbrud_pct,
    afbrudN: uz.afbrud_n,
    kandidatTitle: outcomeIsKandidat ? kand?.titel ?? null : null,
    kandidatOvergangPct: outcomeIsKandidat ? kand?.overgang_pct ?? null : null,
  };
}

export function getUddannelseszoomMeta(): Pick<UddannelseszoomSnapshot, "dataset_date" | "documentation_url" | "matched_count" | "total_kot2026_count"> {
  const { dataset_date, documentation_url, matched_count, total_kot2026_count } = loadUddannelseszoom();
  return { dataset_date, documentation_url, matched_count, total_kot2026_count };
}

export function formatDkk(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return "Ikke oplyst";
  return `${amount.toLocaleString("da-DK")} kr.`;
}

export function formatPct(value: number | null | undefined, maximumFractionDigits = 0): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "Ikke oplyst";
  return `${value.toLocaleString("da-DK", { maximumFractionDigits })}%`;
}

export function formatLikert(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "Ikke oplyst";
  return `${value.toLocaleString("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 2 })} / 5`;
}
