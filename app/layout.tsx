import type { Metadata } from "next";
import localFont from "next/font/local";
import { SiteChrome } from "@/components/SiteChrome";
import { ScrollReveal } from "@/components/ScrollReveal";
import { MotionPreferenceSync } from "@/components/MotionPreference";
import { MOTION_PREFERENCE_BOOTSTRAP } from "@/lib/motion-preference.mjs";
import { aboutReturnScript } from "@/lib/about-return";
import { getSiteConfig } from "@/lib/content";
import { absoluteSiteUrl, withBasePath } from "@/lib/base-path";
import "./globals.css";

// Both typefaces are SIL Open Font License files served from this site.
// Text uses the variable Instrument Sans (weights 400 to 700, widths 75 to 100).
const instrumentSans = localFont({
  src: [
    {
      path: "./fonts/InstrumentSans-Variable.woff2",
      weight: "400 700",
      style: "normal",
    },
  ],
  variable: "--font-instrument-sans",
  fallback: ["Arial", "Helvetica"],
  adjustFontFallback: "Arial",
  display: "swap",
  preload: true,
});

// The site name uses Instrument Serif.
const instrumentSerif = localFont({
  src: [
    {
      path: "./fonts/InstrumentSerif-Regular.woff2",
      weight: "400",
      style: "normal",
    },
  ],
  variable: "--font-instrument-serif",
  fallback: ["Georgia", "Times New Roman"],
  adjustFontFallback: "Times New Roman",
  display: "swap",
  preload: true,
});

// Font tokens from content/site.yml. The schema allows only font-family lists.
function fontTokenStyle(fonts: { body?: string; display?: string }) {
  const declarations = [
    fonts.body ? `--font-body:${fonts.body}` : "",
    fonts.display ? `--font-display:${fonts.display}` : "",
  ].filter(Boolean);
  return declarations.length ? `:root{${declarations.join(";")}}` : "";
}

export async function generateMetadata(): Promise<Metadata> {
  const site = getSiteConfig();
  const origin = site.url || "https://portfolio.example.com";
  const socialImage = absoluteSiteUrl(origin, site.socialImage);

  return {
    metadataBase: new URL(origin),
    title: {
      default: site.name,
      template: `%s — ${site.name}`,
    },
    description: site.description,
    keywords: site.keywords,
    alternates: { canonical: origin },
    icons: {
      icon: [{ url: withBasePath(site.favicon), type: "image/png", sizes: "64x64" }],
      apple: [{ url: withBasePath(site.appleTouchIcon), type: "image/png", sizes: "180x180" }],
    },
    robots: { index: true, follow: true },
    openGraph: {
      title: site.name,
      description: site.description,
      type: "website",
      url: origin,
      locale: site.locale,
      siteName: site.name,
      images: [{ url: socialImage, width: 1200, height: 630, alt: site.socialImageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: site.name,
      description: site.description,
      images: [socialImage],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const site = getSiteConfig();
  const customFontEnabled = process.env.NEXT_PUBLIC_PORTFOLIO_CUSTOM_FONT === "true";
  const htmlClassName = [
    instrumentSans.variable,
    instrumentSerif.variable,
    customFontEnabled ? "custom-font" : "",
  ].filter(Boolean).join(" ");
  const fontTokens = fontTokenStyle(site.fonts);

  return (
    <html lang={site.language} className={htmlClassName} data-theme="light" suppressHydrationWarning>
      {customFontEnabled || site.fonts.stylesheet || fontTokens ? (
        <head>
          {site.fonts.stylesheet ? (
            <>
              <link rel="preconnect" href={new URL(site.fonts.stylesheet).origin} crossOrigin="" />
              <link rel="stylesheet" href={site.fonts.stylesheet} />
            </>
          ) : null}
          {customFontEnabled ? (
            <style>{`@font-face{font-family:"Portfolio Custom";src:url("${withBasePath("/fonts/portfolio-custom.woff2")}") format("woff2");font-style:normal;font-weight:400;font-display:swap}`}</style>
          ) : null}
          {fontTokens ? <style>{fontTokens}</style> : null}
        </head>
      ) : null}
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{const t=localStorage.getItem("make-placid-theme");if(t==="dark"||t==="light"){document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t}}catch{}`,
          }}
        />
        <script id="motion-preference-bootstrap" dangerouslySetInnerHTML={{ __html: MOTION_PREFERENCE_BOOTSTRAP }} />
        <script dangerouslySetInnerHTML={{ __html: aboutReturnScript }} />
        <SiteChrome
          name={site.name}
          aboutLabel={site.aboutLabel}
          closeLabel={site.closeLabel}
        />
        <MotionPreferenceSync />
        <ScrollReveal />
        {children}
        <div className="bottom-rail" aria-hidden="true" />
      </body>
    </html>
  );
}
