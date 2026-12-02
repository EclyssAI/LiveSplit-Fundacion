import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { BRAND_DESCRIPTOR, BRAND_NAME, META_TITLE } from "@/lib/brand";

const OG_IMAGE = { url: "/brand/og.png", width: 1200, height: 630, alt: `${BRAND_NAME}: ${BRAND_DESCRIPTOR}` };

export const metadata: Metadata = {
  // Absolute URLs for og:image/twitter:image (audit: they pointed at the old alias).
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://showsplit-demo.vercel.app"),
  title: META_TITLE,
  description: BRAND_DESCRIPTOR,
  applicationName: BRAND_NAME,
  openGraph: {
    type: "website",
    siteName: BRAND_NAME,
    title: META_TITLE,
    description: BRAND_DESCRIPTOR,
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: META_TITLE,
    description: BRAND_DESCRIPTOR,
    images: [OG_IMAGE],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ECEFF3",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-canvas text-ink antialiased">
        {children}
        {/* Cookie-less page analytics, same-origin (/_vercel/insights); only active on Vercel. */}
        <Analytics />
      </body>
    </html>
  );
}
