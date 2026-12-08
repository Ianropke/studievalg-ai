import type { Metadata } from "next";
import { LIST_CONFIGS } from "@/lib/lists";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const config = LIST_CONFIGS[slug];

  if (!config) {
    return {
      title: "Statistisk Liste | Uddannelsesindsigt",
    };
  }

  const ogImageUrl = `https://uddannelsesindsigt.com/lister/${slug}/opengraph-image`;
  const ogImage = {
    url: ogImageUrl,
    width: 1200,
    height: 630,
    alt: config.title,
  };

  return {
    title: `${config.seoTitle || `${config.title} (2026)`} | Uddannelsesindsigt`,
    description: config.description,
    alternates: {
      canonical: `https://uddannelsesindsigt.com/lister/${slug}`,
    },
    openGraph: {
      title: config.seoTitle || config.title,
      description: config.description,
      url: `https://uddannelsesindsigt.com/lister/${slug}`,
      siteName: "Uddannelsesindsigt",
      locale: "da_DK",
      type: "website",
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title: config.seoTitle || config.title,
      description: config.description,
      images: [ogImageUrl],
    },
  };
}

export default function ListLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
