/**
 * Shared publication metadata for the client catalogue and its score model.
 *
 * These dates describe the checked-in release, not a promise that upstream
 * sources are updated continuously. Keeping them together prevents pages from
 * quietly presenting different freshness claims.
 */
export const DATA_STATUS = {
  catalogue: {
    programmeCount: 1413,
    admissionsUpdatedAt: "2026-12-06",
    admissionsUpdatedLabel: "KOT-optaget 2026 (957 af 957 udbud)",
    source: "UFM/KOT",
  },
  scoring: {
    updatedAt: "2026-12-06",
    updatedLabel: "6. december 2026",
    datasetVersion: "2026.7 (O*NET 31.0, udvidet med lovregulerede professioner)",
    methodologyVersion: "2026.7",
    source: "O*NET 31.0 Work Activities / O*NET-ESCO / DISCO-08",
    mappedProgrammeCount: 715,
    baselineProgrammeCount: 698,
    mappedProgrammeShare: 0.506,
  },
  methodologyReviewedAt: "2026-12-06",
  provenanceCoverageLabel: "O*NET 31.0 anvendes for 715 af 1.413 arkivudbud (525 af 957 aktive 2026-udbud); øvrige udelukkes fra AI-rangering",
} as const;
