/**
 * Helpers for concise, high-CTR Danish SEO titles (<= 60 chars) and
 * meta descriptions (<= 155 chars) without truncating key facts.
 */

const SHORT_INSTITUTION_MAP: Array<[RegExp, string]> = [
  [/københavns universitet/i, "KU"],
  [/aarhus universitet/i, "AU"],
  [/syddansk universitet/i, "SDU"],
  [/aalborg universitet/i, "AAU"],
  [/copenhagen business school/i, "CBS"],
  [/danmarks tekniske universitet/i, "DTU"],
  [/roskilde universitet/i, "RUC"],
  [/it-universitetet/i, "ITU"],
  [/københavns professionshøjskole/i, "KP"],
  [/professionshøjskolen via/i, "VIA"],
  [/professionshøjskolen ucl/i, "UCL"],
  [/professionshøjskolen ucn/i, "UCN"],
  [/professionshøjskolen absalon/i, "Absalon"],
  [/uc syd/i, "UC SYD"],
  [/danmarks medie- og journalisthøjskole/i, "DMJX"],
  [/det kongelige akademi/i, "Det Kgl. Akademi"],
  [/erhvervsakademi aarhus/i, "EAAA"],
  [/erhvervsakademi dania/i, "Dania"],
  [/erhvervsakademi københavn/i, "EK"],
];

export function stripStudyStart(title: string): string {
  return title
    .replace(/,\s*(studiestart|study start)\s*:.*$/i, "")
    .trim();
}

export function shortInstitutionLabel(inst: string): string {
  const trimmed = (inst || "").trim();
  if (!trimmed || /ikke oplyst/i.test(trimmed)) return "";
  for (const [pattern, shortName] of SHORT_INSTITUTION_MAP) {
    if (pattern.test(trimmed)) return shortName;
  }
  return trimmed.length <= 20 ? trimmed : trimmed.split(" - ")[0].trim();
}

function truncateAtWord(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  const sliced = text.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${(lastSpace > 20 ? sliced.slice(0, lastSpace) : sliced).replace(/[,:;\-–—\s]+$/, "")}…`;
}

function extractCoreProgramName(title: string): string {
  const clean = stripStudyStart(title);
  const parts = clean.split(",").map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return parts.slice(0, -1).join(", ");
  }
  return clean;
}

export function buildProgramSeoTitle(params: {
  title: string;
  institution: string;
  kvotientLabel: string;
  isArchived: boolean;
}): string {
  const { title, institution, kvotientLabel, isArchived } = params;
  const coreName = extractCoreProgramName(title);
  const shortInst = shortInstitutionLabel(institution);
  const nameWithInst = shortInst ? `${coreName} (${shortInst})` : coreName;

  if (isArchived) {
    const archivedTitle = `${nameWithInst} – ældre opslag`;
    const withBrand = `${archivedTitle} | Uddannelsesindsigt`;
    if (withBrand.length <= 60) return withBrand;
    if (archivedTitle.length <= 60) return archivedTitle;
    return truncateAtWord(`${coreName} – ældre opslag`, 60);
  }

  const isNumeric = /^\d+(,\d+)?$/.test(kvotientLabel.trim());
  const factPart = isNumeric
    ? `Snit ${kvotientLabel} i 2026`
    : /alle optaget/i.test(kvotientLabel)
      ? "Alle optaget 2026"
      : "Kvote 1 i 2026";

  const base = `${nameWithInst}: ${factPart}`;
  const withBrand = `${base} | Uddannelsesindsigt`;
  if (withBrand.length <= 60) return withBrand;
  if (base.length <= 60) return base;

  const withoutInst = `${coreName}: ${factPart}`;
  if (withoutInst.length <= 60) return withoutInst;

  const budgetForName = Math.max(18, 60 - factPart.length - 2);
  return `${truncateAtWord(coreName, budgetForName)}: ${factPart}`;
}

export function buildProgramMetaDescription(params: {
  title: string;
  institution: string;
  kvotientLabel: string;
  standbyRaw?: string | null;
  isArchived: boolean;
  aiEligible: boolean;
  aiBandLabel?: string;
}): string {
  const { title, institution, kvotientLabel, standbyRaw, isArchived, aiEligible, aiBandLabel } = params;
  const cleanTitle = stripStudyStart(title);
  const instLabel = shortInstitutionLabel(institution) || institution;

  if (isArchived) {
    const desc = `${cleanTitle}: Kvote 1 i 2026: ${kvotientLabel}. Find aktuelle 2026-uddannelser og sammenlign muligheder på Uddannelsesindsigt.`;
    if (desc.length <= 155) return desc;
    const compact = `${extractCoreProgramName(title)}: Kvote 1 i 2026: ${kvotientLabel}. Find aktuelle 2026-uddannelser på Uddannelsesindsigt.`;
    return truncateAtWord(compact, 155);
  }

  const standbyPart =
    standbyRaw && standbyRaw.trim() !== "" && standbyRaw.trim() !== "-" && standbyRaw.trim() !== "–"
      ? ` (standby ${standbyRaw.trim()})`
      : "";
  const suffix =
    aiEligible && aiBandLabel
      ? `Se udvikling 2019–2026, ${aiBandLabel.toLowerCase()} AI-robusthed og sammenlign.`
      : "Se historisk udvikling 2019–2026 og sammenlign uddannelser.";

  const full = `${cleanTitle} (${instLabel}): Kvote 1 i 2026: ${kvotientLabel}${standbyPart}. ${suffix}`;
  if (full.length <= 155) return full;

  const compact = `${extractCoreProgramName(title)} (${instLabel}): Kvote 1 i 2026: ${kvotientLabel}${standbyPart}. ${suffix}`;
  if (compact.length <= 155) return compact;

  const shortFallback = `${extractCoreProgramName(title)} (${instLabel}): Kvote 1 i 2026: ${kvotientLabel}${standbyPart}. Se udvikling 2019–2026.`;
  return truncateAtWord(shortFallback, 155);
}
