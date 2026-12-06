import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { GUIDE_CONFIGS, GUIDE_UPDATED_AT, getGuide } from "@/lib/guides";
import { STUDY_NEWS } from "@/lib/studyNews";
import { DEFAULT_SOCIAL_IMAGE } from "@/lib/siteMetadata";

export function generateStaticParams() {
  return [...Object.keys(GUIDE_CONFIGS), ...STUDY_NEWS.map(({ slug }) => slug)].map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const news = STUDY_NEWS.find((article) => article.slug === slug);
  const guide = news ?? getGuide(slug);

  if (!guide) {
    return { title: "Guide ikke fundet | Uddannelsesindsigt" };
  }

  const url = `https://uddannelsesindsigt.com/guides/${guide.slug}`;
  const fullTitle = `${guide.seoTitle} | Uddannelsesindsigt`;
  const pageTitle = fullTitle.length <= 62 ? fullTitle : guide.seoTitle;
  return {
    title: pageTitle,
    description: guide.description,
    alternates: { canonical: url },
    openGraph: {
      title: guide.seoTitle,
      description: guide.description,
      url,
      siteName: "Uddannelsesindsigt",
      locale: "da_DK",
      type: "article",
      publishedTime: news?.publishedAt,
      images: [DEFAULT_SOCIAL_IMAGE],
    },
  };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const news = STUDY_NEWS.find((article) => article.slug === slug);
  const guide = news ?? getGuide(slug);

  if (!guide) notFound();

  const url = `https://uddannelsesindsigt.com/guides/${guide.slug}`;
  const sources = news ? [news.source, ...(news.additionalSources ?? [])] : [];
  const sourceHeading = sources.length > 1 ? "Originalkilder" : "Originalkilde";
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.description,
    mainEntityOfPage: url,
    author: {
      "@type": "Person",
      name: "Ian Røpke",
      url: "https://uddannelsesindsigt.com/om-os",
    },
    publisher: { "@type": "Organization", name: "Uddannelsesindsigt" },
    dateModified: news ? news.publishedAt : GUIDE_UPDATED_AT,
    inLanguage: "da-DK",
    ...(news && {
      datePublished: news.publishedAt,
      citation: sources.map((source) => ({
        "@type": "CreativeWork",
        name: source.title,
        url: source.href,
        datePublished: source.date,
        publisher: { "@type": "Organization", name: source.publisher },
      })),
    }),
  };
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Forside", item: "https://uddannelsesindsigt.com" },
      { "@type": "ListItem", position: 2, name: "Guides", item: "https://uddannelsesindsigt.com/guides" },
      { "@type": "ListItem", position: 3, name: guide.title, item: url },
    ],
  };

  const relatedNews = STUDY_NEWS.filter((article) => article.slug !== slug && (
    article.primaryCta.href === `/guides/${slug}` ||
    article.relatedLinks.some(({ href }) => href === `/guides/${slug}`)
  ));
  const relatedLinks = [
    ...guide.relatedLinks,
    ...relatedNews.map(({ slug, title, description }) => ({
      href: `/guides/${slug}`, label: title, description,
    })),
  ];
  const primaryCta = (
    <section className="rounded-xl border border-[#0F9D6E]/20 bg-[#E3F6EE] p-5 sm:p-6">
      {news ? null : <p className="text-[11px] font-bold uppercase tracking-wider text-[#0B7A57]">Prøv det i værktøjet</p>}
      <h2 className="mt-1 text-lg font-bold font-display">{news ? "Dit næste skridt" : guide.primaryCta.label}</h2>
      <p className="mt-2 text-xs leading-relaxed text-[#345B4E]">{guide.primaryCta.description}</p>
      <Link
        href={guide.primaryCta.href}
        className="mt-4 inline-flex rounded-lg bg-[#12172B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-2"
      >
        {news ? guide.primaryCta.label : "Åbn værktøjet"} →
      </Link>
    </section>
  );

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#12172B]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <Header />

      <main id="main-content" tabIndex={-1} className="max-w-4xl mx-auto px-6 py-10 space-y-8">
        <nav aria-label="Brødkrummer" className="flex flex-wrap items-center gap-2 text-xs text-[#545D71]">
          <Link href="/" className="hover:underline">Forside</Link>
          <span>/</span>
          <Link href="/guides" className="hover:underline">Guides</Link>
          <span>/</span>
          <span className="font-medium text-[#12172B]">{guide.title}</span>
        </nav>

        <article className="space-y-8">
          <header className="space-y-4 border-b border-[#E7E9EF] pb-7">
            <span className="inline-flex rounded-full border border-[#2563EB]/20 bg-[#EFF6FF] px-3 py-1 text-[11px] font-bold text-[#1D4ED8]">
              {guide.badge}
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight font-display">{guide.title}</h1>
            <p className="text-xs text-[#545D71]">
              Redaktion:{" "}
              <Link href="/om-os" className="font-semibold text-[#12172B] hover:underline">
                Uddannelsesindsigt (Ian Røpke)
              </Link>{" "}
              ·{" "}
              {news ? (
                <>
                  Udgivet{" "}
                  <time dateTime={news.publishedAt}>
                    {new Intl.DateTimeFormat("da-DK", { dateStyle: "long", timeZone: "UTC" }).format(new Date(news.publishedAt))}
                  </time>
                </>
              ) : (
                <>
                  Opdateret{" "}
                  <time dateTime={GUIDE_UPDATED_AT}>
                    {new Intl.DateTimeFormat("da-DK", { dateStyle: "long", timeZone: "UTC" }).format(new Date(GUIDE_UPDATED_AT))}
                  </time>
                </>
              )}
            </p>
            <p className="max-w-3xl text-sm leading-relaxed text-[#545D71]">{guide.intro}</p>
          </header>

          {news ? null : primaryCta}

          {guide.sections.map((section) => (
            <section key={section.title} className="rounded-xl border border-[#E7E9EF] bg-white p-6 sm:p-7 card-shadow">
              <h2 className="text-xl font-bold font-display">{section.title}</h2>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#545D71]">
                {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              </div>
              {section.bullets && (
                <ul className="mt-4 space-y-2 text-sm text-[#545D71]">
                  {section.bullets.map((bullet) => (
                    <li key={bullet} className="flex gap-2">
                      <span aria-hidden="true" className="font-bold text-[#087454]">✓</span>
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          {news ? (
            <>
              <section aria-labelledby="source-heading" className="rounded-xl border border-[#E7E9EF] bg-white p-6">
                <h2 id="source-heading" className="text-lg font-bold font-display">{sourceHeading}</h2>
                <ul className="mt-2 space-y-4">
                  {sources.map((source) => (
                    <li key={source.href}>
                      <p className="text-sm text-[#545D71]">
                        {source.publisher} · <time dateTime={source.date}>{source.dateLabel}</time>
                      </p>
                      <a href={source.href} className="mt-1 inline-block text-sm font-semibold text-[#1D4ED8] underline underline-offset-2">
                        {source.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
              {primaryCta}
            </>
          ) : null}

          {guide.questions.length > 0 ? (
            <section aria-labelledby="faq-heading" className="space-y-4">
              <h2 id="faq-heading" className="text-xl font-bold font-display">Ofte stillede spørgsmål</h2>
              <div className="space-y-3">
                {guide.questions.map((item) => (
                  <details key={item.question} className="group rounded-xl border border-[#E7E9EF] bg-white p-5">
                    <summary className="cursor-pointer list-none text-sm font-bold text-[#12172B] focus:outline-none focus:ring-2 focus:ring-[#2563EB] rounded">
                      {item.question}
                    </summary>
                    <p className="mt-3 text-xs leading-relaxed text-[#545D71]">{item.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          ) : null}

          <section className="rounded-xl border border-[#D8DBE4] bg-white p-6 space-y-4">
            <h2 className="text-lg font-bold font-display">Læs også</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {relatedLinks.map((link) => (
                <Link key={link.href} href={link.href} className="rounded-lg border border-[#E7E9EF] bg-[#F7F8FA] p-4 hover:bg-[#EFF6FF] hover:border-[#2563EB]/30 transition">
                  <span className="block text-xs font-bold text-[#12172B]">{link.label}</span>
                  <span className="mt-1 block text-[11px] leading-relaxed text-[#545D71]">{link.description}</span>
                </Link>
              ))}
            </div>
          </section>

          <p className="text-[11px] leading-relaxed text-[#667085]">
            Uddannelsesindsigt er beslutningsstøtte og ikke en officiel optagelsesmyndighed. Kontrollér altid aktuelle adgangskrav, frister og studieordninger hos uddannelsesstedet og Optagelse.dk.
          </p>
        </article>
      </main>
    </div>
  );
}
