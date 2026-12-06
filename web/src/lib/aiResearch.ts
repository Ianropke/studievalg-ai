export type ResearchStatus = "OBSERVERET" | "FORSKNINGSRESULTAT" | "MODELINDIKATOR";

export interface AIResearchInsight {
  id: string;
  value: string;
  title: string;
  summary: string;
  meaningForStudents: string;
  caution: string;
  geography: string;
  published: string;
  status: ResearchStatus;
  sourceLabel: string;
  sourceUrl: string;
}

export const AI_RESEARCH_UPDATED_AT = "6. december 2026";

/**
 * Curated context for young people choosing an education.
 *
 * These observations are deliberately separate from programme scores. A source
 * about countries, companies or occupations is not evidence for the outcome of
 * one Danish programme.
 */
export const AI_RESEARCH_INSIGHTS: AIResearchInsight[] = [
  {
    id: "nationalbanken-ai-2026",
    value: "DK-register",
    title: "AI-virksomheder ansætter færre unge og højtuddannede — samlet beskæftigelse holder",
    summary: "Danmarks Nationalbanks registeranalyse viser lavere ansættelsesvækst blandt unge og akademikere i virksomheder, der tager AI i brug, uden at den samlede arbejdsløshed er steget.",
    meaningForStudents: "Indgangen til det første job efter studiet kan kræve mere konkret erfaring end tidligere. Kig efter uddannelser med praktik, projektarbejde, studiejob og tæt kontakt til praksis.",
    caution: "Analysen måler danske virksomheder og grupper samlet — ikke udfaldet for den enkelte uddannelse.",
    geography: "Danmark",
    published: "16. september 2026",
    status: "FORSKNINGSRESULTAT",
    sourceLabel: "Danmarks Nationalbank",
    sourceUrl: "https://www.nationalbanken.dk/da/viden-og-nyheder/publikationer-og-taler/analyse/2026/kunstig-intelligens-og-arbejdsmarkedet-omstillingen-er-begyndt",
  },
  {
    id: "dk-business-ai-use-2026",
    value: "59%",
    title: "af danske virksomheder bruger nu AI (88% blandt store)",
    summary: "Danmarks Statistiks opgørelse ITAV28 viser et spring på 17 procentpoint fra 42% i 2025 og 15% i 2023. Blandt virksomheder med 10–49 ansatte bruger 55% AI, og blandt 250+ ansatte hele 88%.",
    meaningForStudents: "AI bliver hurtigt et almindeligt arbejdsredskab på tværs af brancher. Vælg et fag, du vil fordybe dig i, og lær at bruge og kontrollere AI fagligt sikkert.",
    caution: "Virksomhedsudbredelse fortæller ikke, hvilke stillinger der vokser eller falder efter en bestemt uddannelse.",
    geography: "Danmark",
    published: "2026",
    status: "OBSERVERET",
    sourceLabel: "Danmarks Statistik (ITAV28)",
    sourceUrl: "https://www.statistikbanken.dk/ITAV28",
  },
  {
    id: "oecd-ai-surveys-2026",
    value: "47% vs. 9%",
    title: "arbejdsgivere peger oftest på nyuddannede ved AI-tilpasning",
    summary: "OECD's undersøgelse blandt 8.000+ arbejdsgivere og 22.000+ lønmodtagere i 14 lande viser ingen udbredt AI-fyring (ca. 1% samlet), men ansættelsesstop (38%) slår igennem oftere end afskedigelser (28%) — især for early-career (47%) mod erfarne (9%).",
    meaningForStudents: "Færre opslåede begynderstillinger i rutinetunge kontorfag gør studiejob, praktik og selvstændig problemløsning ekstra vigtige før dimission.",
    caution: "International survey i 14 OECD-lande (ikke særskilte danske registertal); måler arbejdsgiveres vurdering på kort sigt.",
    geography: "14 OECD-lande",
    published: "1. december 2026",
    status: "FORSKNINGSRESULTAT",
    sourceLabel: "OECD (dec. 2026)",
    sourceUrl: "https://www.oecd.org/en/publications/who-will-be-the-workers-most-affected-by-ai_14dc6f89-en.html",
  },
  {
    id: "star-recruitment-autumn-2026",
    value: "~7%",
    title: "forgæves rekrutteringer for akademisk arbejde — fortsat høj mangel på faglærte",
    summary: "STAR's Rekrutteringssurvey for efteråret 2026 viser fortsat markante rekrutteringsudfordringer inden for bl.a. jern, metal og auto samt bygge og anlæg, mens andelen inden for akademisk arbejde er faldet til ca. 7%.",
    meaningForStudents: "Se efterspørgsel sammen med dimittendledighed og dine egne interesser — særligt hvis du overvejer professionsbachelorer, tekniske fag eller akademiske generalistuddannelser.",
    caution: "Tallene gælder overordnede erhvervsgrupper i Danmark, ikke den enkelte uddannelse direkte.",
    geography: "Danmark",
    published: "Oktober 2026",
    status: "OBSERVERET",
    sourceLabel: "STAR (efterår 2026)",
    sourceUrl: "https://star.dk/om-styrelsen/nyt/nyheder-og-aktuelt-fra-styrelsen-for-arbejdsmarked-og-rekruttering/2026/10/rekrutteringssurvey-efteraar-2026",
  },
  {
    id: "ae-dk-employment-2026",
    value: "6 ud af 10",
    title: "danske virksomheder bruger AI — men beskæftigelsen stiger stadig i udsatte fag",
    summary: "En analyse fra Arbejderbevægelsens Erhvervsråd (AE) bekræfter, at Danmark er blandt de mest AI-digitale lande i EU, samtidig med at den samlede beskæftigelse fortsat er steget i de mest AI-eksponerede jobfunktioner.",
    meaningForStudents: "Høj AI-eksponering i et fag er ikke lig med, at jobbene forsvinder i Danmark. Det afgørende er, hvordan opgaverne ændrer sig i praksis.",
    caution: "Overordnet dansk arbejdsmarkedsanalyse på jobfunktionsniveau — ikke en garanti for nyuddannede på enkeltuddannelser.",
    geography: "Danmark",
    published: "December 2026",
    status: "FORSKNINGSRESULTAT",
    sourceLabel: "Arbejderbevægelsens Erhvervsråd",
    sourceUrl: "https://www.ae.dk/debatindlaeg/2026-12-danske-virksomheder-er-laengst-fremme-i-brugen-af-kunstig-intelligens-i-europa",
  },
  {
    id: "pwc-barometer-2026",
    value: "+62%",
    title: "annonceret lønpræmie i job med AI-kompetencer — og højere krav til begynderstillinger",
    summary: "PwC's analyse af over 1 mia. jobopslag i 27 lande peger på en lønpræmie på ca. 62% i stillinger, der efterspørger AI-kompetencer, samt at basisopgaver automatiseres, så begynderjob tidligere kræver dømmekraft.",
    meaningForStudents: "Spørg på studiet, hvordan du lærer at kvalitetssikre AI-output, analysere komplekse sager og tage fagligt ansvar — ikke kun at skrive hurtige udkast.",
    caution: "Baseret på globale jobopslag og annoncerede lønninger i 27 lande; afspejler ikke danske overenskomstlønninger 1:1.",
    geography: "Globalt (27 lande)",
    published: "2026",
    status: "FORSKNINGSRESULTAT",
    sourceLabel: "PwC AI Jobs Barometer 2026",
    sourceUrl: "https://www.pwc.com/gx/en/services/ai/ai-jobs-barometer.html",
  },
  {
    id: "dk-young-ai-use",
    value: "66%",
    title: "af de 16–24-årige brugte AI ugentligt i 2025",
    summary: "Andelen steg fra 34% i 2024. 62% af de unge brugte AI i forbindelse med skole eller uddannelse.",
    meaningForStudents: "Evnen til at bruge AI kritisk og fagligt er allerede en studiekompetence. Se derfor også på, hvordan en uddannelse lærer dig at vurdere, kontrollere og anvende AI — ikke kun om faget er eksponeret.",
    caution: "Tallet beskriver brug blandt unge i Danmark, ikke om en bestemt uddannelse giver bedre jobmuligheder.",
    geography: "Danmark",
    published: "4. marts 2026",
    status: "OBSERVERET",
    sourceLabel: "Danmarks Statistik",
    sourceUrl: "https://www.dst.dk/da/Statistik/udgivelser/NytHtml?cid=52821",
  },
  {
    id: "ilo-empirical-evidence-2026",
    value: "2026",
    title: "Hvad viser internationale undersøgelser af AI på arbejdspladsen?",
    summary: "ILO's forskningsoversigt peger på ujævne produktivitetsgevinster, som ofte ikke er verificeret. Hidtil er omfattende jobtab begrænset, mens mulighederne for yngre arbejdere kan komme under pres.",
    meaningForStudents: "Undersøg hvordan uddannelsen giver dig faglig fordybelse, erfaring med AI og mulighed for praktik eller studiejob. Tal med studerende om deres vej ind i faget.",
    caution: "Oversigten samler internationale undersøgelser. Den forudsiger hverken jobmuligheder eller jobtab for en bestemt dansk uddannelse.",
    geography: "Internationalt",
    published: "1. juni 2026",
    status: "FORSKNINGSRESULTAT",
    sourceLabel: "ILO: empirisk evidens",
    sourceUrl: "https://www.ilo.org/publications/impact-genai-jobs-productivity-and-work-organization-review-empirical",
  },
  {
    id: "ilo-transformation",
    value: "1 af 4",
    title: "job globalt er potentielt eksponeret for generativ AI",
    summary: "ILO og NASK vurderer, at transformation af arbejdsopgaver er mere sandsynlig end fuld erstatning af hele job.",
    meaningForStudents: "Undersøg hvilke opgaver du gerne vil være god til, og om AI mest kan overtage rutiner eller hjælpe fagpersonen. Et job består næsten altid af flere forskellige opgaver.",
    caution: "Det er et globalt eksponeringsindeks baseret på arbejdsopgaver — ikke en måling af jobtab i Danmark.",
    geography: "Globalt",
    published: "20. maj 2025",
    status: "MODELINDIKATOR",
    sourceLabel: "ILO–NASK",
    sourceUrl: "https://www.ilo.org/resource/news/one-four-jobs-risk-being-transformed-genai-new-ilo%E2%80%93nask-global-index-shows",
  },
  {
    id: "stanford-entry-level",
    value: "−19%",
    title: "relativ beskæftigelsesudvikling for unge i stærkt AI-eksponerede job i USA",
    summary: "Et amerikansk studie finder en foreløbig forskel for 22–25-årige, især gennem lavere nyansættelse frem for flere afskedigelser.",
    meaningForStudents: "De første jobår kan ændre sig hurtigere end hele fag forsvinder. Praktik, portfolio, domæneviden og evnen til at arbejde sammen med AI kan derfor få større betydning.",
    caution: "Amerikansk observationsstudie. Resultatet svækkes ved kontrol for uddannelse og er ikke dokumenteret for danske dimittender.",
    geography: "USA",
    published: "12. august 2026, revideret analyse",
    status: "FORSKNINGSRESULTAT",
    sourceLabel: "Stanford Digital Economy Lab",
    sourceUrl: "https://digitaleconomy.stanford.edu/publication/canaries-in-the-coal-mine-six-facts-about-the-recent-employment-effects-of-artificial-intelligence/",
  },
  {
    id: "anthropic-cadences-2026",
    value: "52 / 45",
    title: "augmentation kontra automation i observeret Claude-brug (opdateret juni 2026)",
    summary: "Anthropic Economic Index målte 52% samarbejde mod 45% automatisering i grundanalysen og fulgte i juni 2026 op med rapporten 'Cadences' om arbejdsrytmer, artifacts og oplevede krav i juniorroller.",
    meaningForStudents: "Spørg ikke kun, om AI kan udføre en opgave. Spørg også, om du kan blive bedre til faget ved at bruge AI, og hvilke dele der fortsat kræver dømmekraft og ansvar.",
    caution: "Platformsspecifik analyse af Claude-brug. Fordelingen ændrer sig over tid og er ikke en universel arbejdsmarkedsprognose.",
    geography: "Global platformstrafik",
    published: "26. juni 2026",
    status: "FORSKNINGSRESULTAT",
    sourceLabel: "Anthropic Economic Index",
    sourceUrl: "https://www.anthropic.com/research/economic-index-june-2026-report",
  },
];

export const STATUS_LABELS: Record<ResearchStatus, string> = {
  OBSERVERET: "Observeret statistik",
  FORSKNINGSRESULTAT: "Forskningsresultat",
  MODELINDIKATOR: "Modelbaseret eksponering",
};
