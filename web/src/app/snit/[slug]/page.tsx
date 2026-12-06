import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GPA_HUBS, getHubConfig, getHubPageData } from "@/lib/seoHubs";
import { SeoHubView } from "@/components/SeoHubView";
import { DEFAULT_SOCIAL_IMAGE } from "@/lib/siteMetadata";

export function generateStaticParams() {
  return GPA_HUBS.map((hub) => ({ slug: hub.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const config = getHubConfig("snit", slug);
  if (!config) return { title: "Oversigt ikke fundet | Uddannelsesindsigt" };

  const url = `https://uddannelsesindsigt.com/snit/${slug}`;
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

export default async function SnitHubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = getHubPageData("snit", slug);
  if (!data) notFound();
  return <SeoHubView data={data} />;
}
