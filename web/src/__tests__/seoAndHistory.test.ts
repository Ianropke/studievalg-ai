import assert from "node:assert/strict";
import catalog from "../../public/data/all_programs_catalog.json";
import { getAdmission2026, admission2026Institution, admission2026Label } from "../lib/admissions2026";
import { browsePrograms } from "../lib/browseCatalog";
import { buildProgramMetaDescription, buildProgramSeoTitle } from "../lib/seoHelpers";
import { buildAdmissionsHistory, buildProgramFaq } from "../lib/admissionsHistory";
import { getEnrichedScores, type RawProgramScores } from "../lib/domainScoring";
import { aiBand, roundAiScore } from "../lib/aiPresentation";
import type { CatalogProgramItem } from "../lib/slugUtils";
import { getAllPrograms } from "../lib/slugs";
import { getUddannelseszoomByKot } from "../lib/uddannelseszoom";
import { ALL_HUB_PATHS, getHubPageData } from "../lib/seoHubs";
import { LIST_CONFIGS, getListData } from "../lib/lists";

const active = browsePrograms;
assert.equal(active.length, 957);

for (const prog of active) {
  const title = String(prog.udbud_titel || "");
  const inst = admission2026Institution(prog);
  const admission = getAdmission2026(prog);
  const kv = admission2026Label(admission);
  const enriched = getEnrichedScores(title, prog.scores as RawProgramScores);
  const seoTitle = buildProgramSeoTitle({
    title,
    institution: inst,
    kvotientLabel: kv,
    isArchived: false,
  });
  const seoDesc = buildProgramMetaDescription({
    title,
    institution: inst,
    kvotientLabel: kv,
    standbyRaw: admission.kind === "matched" ? admission.record.standby_raw : null,
    isArchived: false,
    aiEligible: enriched.ranking_eligible.ai,
    aiBandLabel: aiBand(enriched.ai_resilience),
  });

  assert.equal(seoTitle.length <= 60, true, `Title > 60 (${seoTitle.length}): ${seoTitle}`);
  assert.equal(seoDesc.length <= 155, true, `Desc > 155 (${seoDesc.length}): ${seoDesc}`);
  assert.equal(seoDesc.includes("2026"), true, `Desc missing 2026: ${seoDesc}`);
  assert.equal(seoDesc.includes("Vi har endnu ikke et AI-estimat"), false, `Negative AI text leaked: ${seoDesc}`);
}

// Check archived description contract (e.g., 10318)
const archived = (catalog as unknown as CatalogProgramItem[]).find((p) => p.kot_nr === "10318")!;
const archivedDesc = buildProgramMetaDescription({
  title: String(archived.udbud_titel),
  institution: admission2026Institution(archived),
  kvotientLabel: admission2026Label(getAdmission2026(archived)),
  isArchived: true,
  aiEligible: false,
});
assert.match(archivedDesc, /2026.*Adgangstal mangler/i);

// Check KOT 10234 historical trend (full 2019, 2022–2026) & FAQ
const serverActive = getAllPrograms().filter((p) => getAdmission2026(p).kind === "matched");
const biotech = serverActive.find((p) => p.kot_nr === "10234")!;
const biotechAdm = getAdmission2026(biotech);
const history = buildAdmissionsHistory(biotech, biotechAdm);
assert.deepEqual(
  history.points.map((p) => p.year),
  [2019, 2022, 2023, 2024, 2025, 2026],
);
assert.equal(history.standby2026, "6,0");
assert.equal(history.deltaFrom2025, -0.9);

const enrichedBiotech = getEnrichedScores(String(biotech.udbud_titel), biotech.scores as RawProgramScores);
const faqs = buildProgramFaq({
  title: String(biotech.udbud_titel),
  institution: admission2026Institution(biotech),
  kvotientLabel: admission2026Label(biotechAdm),
  history,
  relatedCount: 0,
  relatedInstitutions: [],
  aiEligible: enrichedBiotech.ranking_eligible.ai,
  aiBandLabel: aiBand(enrichedBiotech.ai_resilience),
  roundedAiScore: roundAiScore(enrichedBiotech.ai_resilience),
});
assert.equal(faqs.length, 3);
assert.match(faqs[0].answer, /7,2/);
assert.match(faqs[0].answer, /6,0/);

// Check Uddannelseszoom lookup & 4th FAQ for Medicin (10110) and Sygeplejerske KP (56040)
const uzMed = getUddannelseszoomByKot("10110");
assert.notEqual(uzMed, null);
assert.equal(uzMed!.afbrud_pct, 6);
assert.equal(uzMed!.kandidat_udfald?.maanedloen_nyudd, 48600);
const uzSyg = getUddannelseszoomByKot("56040");
assert.notEqual(uzSyg, null);
assert.equal(uzSyg!.maanedloen_nyudd, 36300);
assert.equal(uzSyg!.praktik_pct, 40.19);
const medFaqs = buildProgramFaq({
  title: "Medicin, København Ø",
  institution: "Københavns Universitet",
  kvotientLabel: "11,2",
  history,
  relatedCount: 3,
  relatedInstitutions: ["Aarhus Universitet"],
  aiEligible: true,
  aiBandLabel: "Høj",
  roundedAiScore: 84,
  observedPayDkk: uzMed!.kandidat_udfald!.maanedloen_nyudd,
  observedUnemploymentPct: uzMed!.kandidat_udfald!.ledighed_nyudd_pct,
  observedOutcomeIsKandidat: true,
  observedKandidatTitle: "Medicin (Københavns Universitet)",
});
assert.equal(medFaqs.length, 4);
assert.match(medFaqs[3].answer, /48\.600 kr\./);

console.log("SEO helpers, 957 title/meta lengths, 2019–2026 historical trend, Uddannelseszoom & FAQ verified");

// Verify all 40 SEO hubs (snit, universitet, by, fag)
assert.equal(ALL_HUB_PATHS.length, 40);
for (const { kind, slug } of ALL_HUB_PATHS) {
  const data = getHubPageData(kind, slug);
  assert.notEqual(data, null, `Hub missing: ${kind}/${slug}`);
  assert.equal(data!.items.length > 0, true, `Hub empty: ${kind}/${slug}`);
  assert.equal(
    data!.config.seoTitle.length <= 60,
    true,
    `Hub seoTitle > 60 (${data!.config.seoTitle.length}): ${data!.config.seoTitle}`,
  );
  assert.equal(
    data!.config.description.length <= 155,
    true,
    `Hub description > 155 (${data!.config.description.length}): ${data!.config.description}`,
  );
  assert.equal(
    data!.config.searchHref.startsWith("/#valg?"),
    true,
    `Hub searchHref must use fragment: ${data!.config.searchHref}`,
  );
}
const medicinHub = getHubPageData("fag", "medicin")!;
assert.match(medicinHub.config.seoTitle, /AU/);
assert.match(medicinHub.config.seoTitle, /SDU/);
const alleOptagetHub = getHubPageData("snit", "alle-optaget")!;
assert.equal(alleOptagetHub.items.length, 522);
assert.match(alleOptagetHub.config.seoTitle, /522/);
console.log("All 40 SEO hubs verified (non-empty, titles <= 60, descriptions <= 155, fragment links)");

// Verify all 8 toplists (including 4 new observed Uddannelseszoom 2026 lists)
const listSlugs = Object.keys(LIST_CONFIGS);
assert.equal(listSlugs.length, 8);
for (const slug of listSlugs) {
  const res = getListData(slug);
  assert.notEqual(res, null, `List missing: ${slug}`);
  assert.equal(res!.items.length >= 10, true, `List has < 10 items (${res!.items.length}): ${slug}`);
  const fullTitle = `${res!.config.seoTitle || `${res!.config.title} (2026)`} | Uddannelsesindsigt`;
  assert.equal(fullTitle.length <= 60, true, `List <title> > 60 (${fullTitle.length}): ${fullTitle}`);
  assert.equal(
    res!.config.description.length <= 155,
    true,
    `List description > 155 (${res!.config.description.length}): ${res!.config.description}`,
  );
  for (const item of res!.items) {
    assert.equal(Number.isFinite(item.numeric), true, `Non-finite metric in ${slug}: ${item.program.udbud_titel}`);
    if (res!.config.dataKind === "observed_register") {
      const kv = admission2026Label(getAdmission2026(item.program));
      assert.equal(/ikke oprettet|ingen optaget/i.test(kv), false, `Excluded status leaked in ${slug}: ${kv}`);
    }
  }
}

for (const observedSlug of [
  "hoejest-loen-efter-uddannelse",
  "hoejest-loen-med-lavt-snit",
  "lavest-ledighed-uddannelser",
  "hoejest-frafald-uddannelser",
]) {
  const data = getListData(observedSlug)!;
  console.log(`\n=== TOP 5 ${observedSlug} ===`);
  for (const item of data.items.slice(0, 5)) {
    console.log(
      `#${item.rank} | ${item.valueDisplay} | kv=${admission2026Label(getAdmission2026(item.program))} | ${item.program.udbud_titel} (${admission2026Institution(item.program)}) | ${item.secondaryLabel || ""}`,
    );
  }
}
console.log("\nAll 8 toplists verified.");
