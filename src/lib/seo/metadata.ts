import type { Metadata } from "next";

export function getSiteUrl(): URL {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) {
    return new URL(explicit.startsWith("http") ? explicit : `https://${explicit}`);
  }
  const railwayDomain = process.env.RAILWAY_PUBLIC_DOMAIN?.trim();
  if (railwayDomain) {
    return new URL(railwayDomain.startsWith("http") ? railwayDomain : `https://${railwayDomain}`);
  }
  const prodVercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (prodVercel) {
    return new URL(`https://${prodVercel}`);
  }
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return new URL(`https://${vercelUrl}`);
  }
  return new URL("http://localhost:3000");
}

const OG_IMAGE = {
  url: "/brand/og-card.png",
  width: 1200,
  height: 630,
  alt: "Merged | Your stocks. Your liquidity.",
};

export function buildRouteMetadata(params: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  return {
    title: params.title,
    description: params.description,
    alternates: {
      canonical: params.path,
    },
    openGraph: {
      type: "website",
      siteName: "Merged",
      url: params.path,
      title: params.title,
      description: params.description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: params.title,
      description: params.description,
      images: [OG_IMAGE.url],
    },
  };
}
