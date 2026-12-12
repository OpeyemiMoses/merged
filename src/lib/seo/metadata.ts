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
  return new URL("https://merged-web-production-84af5b79.up.railway.app");
}

function getSectionLabel(path: string): string {
  if (path === "/") return "Base";
  if (path.startsWith("/docs")) return "Documentation";
  if (path.startsWith("/how-to-use")) return "Guide";
  if (path.startsWith("/privacy")) return "Privacy Policy";
  if (path.startsWith("/disclaimer")) return "Risk Disclosures";
  if (path.startsWith("/app/agent")) return "Repay Agent";
  if (path.startsWith("/app/markets")) return "Markets";
  if (path.startsWith("/app/borrow")) return "Borrow USDC";
  if (path.startsWith("/app/supply")) return "Supply Vaults";
  if (path.startsWith("/app/portfolio") || path.startsWith("/app/positions")) return "Portfolio";
  if (path.startsWith("/app/activity")) return "Activity";
  return "Protocol";
}

export function buildRouteMetadata(params: {
  title: string;
  description: string;
  path: string;
  section?: string;
}): Metadata {
  const isHome = params.path === "/";
  const section = params.section ?? getSectionLabel(params.path);
  const ogImageUrl = isHome
    ? "/brand/og-card.png"
    : `/api/og?title=${encodeURIComponent(params.title)}&subtitle=${encodeURIComponent(params.description)}&section=${encodeURIComponent(section)}`;

  const imageMeta = {
    url: ogImageUrl,
    width: 1200,
    height: 630,
    type: "image/png",
    alt: params.title,
  };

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
      images: [imageMeta],
    },
    twitter: {
      card: "summary_large_image",
      title: params.title,
      description: params.description,
      images: [ogImageUrl],
    },
  };
}
