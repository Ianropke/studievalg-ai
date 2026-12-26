export interface AdmissionsMilestone {
  id: string;
  monthDay: string; // MM-DD
  dateLabel: string;
  shortTitle: string;
  title: string;
  description: string;
  appliesTo: "alle" | "kvote2" | "kvote1";
  officialUrl?: string;
}

export const ADMISSIONS_MILESTONES: AdmissionsMilestone[] = [
  {
    id: "aabent-hus",
    monthDay: "02-01",
    dateLabel: "Jan.–feb.",
    shortTitle: "Åbent hus",
    title: "Åbent hus og studievalgsforberedelse",
    description:
      "Besøg universiteter og professionshøjskoler, tal med nuværende studerende, og tjek fagniveauer og adgangskrav på de uddannelser, du overvejer.",
    appliesTo: "alle",
    officialUrl: "https://www.ug.dk/videregaaende-uddannelse",
  },
  {
    id: "kvote2-frist",
    monthDay: "03-15",
    dateLabel: "15. marts kl. 12:00",
    shortTitle: "Kvote 2-frist",
    title: "Ansøgningsfrist for Kvote 2",
    description:
      "Frist for at søge via Kvote 2, internationale eksamener og uddannelser med optagelsesprøve på Optagelse.dk.",
    appliesTo: "kvote2",
    officialUrl: "https://www.optagelse.dk/videregaaende/",
  },
  {
    id: "kvote1-frist",
    monthDay: "07-05",
    dateLabel: "5. juli kl. 12:00",
    shortTitle: "Kvote 1-frist",
    title: "Ansøgningsfrist for Kvote 1",
    description:
      "Sidste frist for at søge på baggrund af dit gymnasiale karaktergennemsnit. Husk at tjekke din prioriterede rækkefølge.",
    appliesTo: "kvote1",
    officialUrl: "https://www.optagelse.dk/videregaaende/",
  },
  {
    id: "optagelsessvar",
    monthDay: "07-28",
    dateLabel: "28. juli",
    shortTitle: "Svar på optagelse",
    title: "Besked om optagelse & ledige pladser",
    description:
      "Du får svar på din ansøgning. Har du ikke fået plads, offentliggøres listen over uddannelser med ledige studiepladser samme dag.",
    appliesTo: "alle",
    officialUrl: "https://www.ug.dk/artikel/aarets-optagelsestal",
  },
  {
    id: "studiestart",
    monthDay: "09-01",
    dateLabel: "Aug.–sep.",
    shortTitle: "Studiestart",
    title: "Semester- og studiestart (sommeroptag)",
    description:
      "Introforløb og undervisning begynder på sommeroptaget. Enkelte uddannelser har desuden vinterstart i januar–februar.",
    appliesTo: "alle",
  },
];

export interface NextDeadlineInfo {
  milestone: AdmissionsMilestone;
  targetYear: number;
  daysUntil: number;
  isToday: boolean;
}

export function getNextAdmissionsDeadline(now: Date = new Date()): NextDeadlineInfo {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const candidates: Array<{ milestone: AdmissionsMilestone; date: Date }> = [];

  for (const milestone of ADMISSIONS_MILESTONES) {
    const [m, d] = milestone.monthDay.split("-").map(Number);
    let target = new Date(now.getFullYear(), m - 1, d);
    if (target.getTime() < startOfToday.getTime()) {
      target = new Date(now.getFullYear() + 1, m - 1, d);
    }
    candidates.push({ milestone, date: target });
  }

  candidates.sort((a, b) => a.date.getTime() - b.date.getTime());
  const next = candidates[0];
  const msPerDay = 24 * 60 * 60 * 1000;
  const daysUntil = Math.max(0, Math.round((next.date.getTime() - startOfToday.getTime()) / msPerDay));

  return {
    milestone: next.milestone,
    targetYear: next.date.getFullYear(),
    daysUntil,
    isToday: daysUntil === 0,
  };
}
