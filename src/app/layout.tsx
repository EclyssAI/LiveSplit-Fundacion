import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";

export const metadata: Metadata = {
  title: "LiveSplit — consignor statements from your Whatnot report",
  description:
    "Upload your Whatnot weekly orders CSV. See fees, refunds and what you kept, and send every consignor a statement with a running balance. Independent tool, not affiliated with Whatnot, Inc.",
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
