import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SUBJECT_HUBS, getHubConfig, getHubPageData } from "@/lib/seoHubs";
import { SeoHubView } from "@/components/SeoHubView";
import { DEFAULT_SOCIAL_IMAGE } from "@/lib/siteMetadata";

export function generateStaticParams() {
  return SUBJECT_HUBS.map((hub) => ({ slug: hub.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const config = getHubConfig("fag", slug);
  if (!config) return { title: "Oversigt ikke fundet | Uddannelsesindsigt" };

  const url = `https://uddannelsesindsigt.com/fag/${slug}`;
  return {
    title: config.seoTitle,
    description: config.description,
    alternates: { canonical: url },
    openGraph: {
      title: config.seoTitle,
      description: config.description,
      url,
      siteName: "Uddannelsesindsigt",
      locale: "da_DK",
      type: "website",
      images: [DEFAULT_SOCIAL_IMAGE],
    },
  };
}

export default async function FagHubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = getHubPageData("fag", slug);
  if (!data) notFound();
  return <SeoHubView data={data} />;
}
