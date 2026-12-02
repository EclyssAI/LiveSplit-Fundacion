import type { Metadata } from "next";
import { LEGAL_CONTACT, LegalPage, LegalSection } from "@/components/landing/LegalPage";
import { BRAND_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: `Privacy — ${BRAND_NAME}`,
  description: `How the ${BRAND_NAME} prototype handles data: synthetic demo data, browser-only workspace, cookie-less analytics.`,
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage title={`Privacy at ${BRAND_NAME}`}>
      <p>
        {BRAND_NAME} is a pre-launch prototype. This page says what the public demo collects, and what it doesn&apos;t.
      </p>
      <LegalSection title="Demo data">
        <p>
          The public demo uses synthetic sample files only. Uploading your own files is turned off in the demo, so we
          don&apos;t receive your Whatnot reports or any other financial files.
        </p>
      </LegalSection>
      <LegalSection title="What stays in your browser">
        <p>
          Your demo workspace (sample imports, consignors, statements, your shop name) is saved in your browser&apos;s
          local storage. It never leaves your device unless you export it. Clear it anytime from Settings or your
          browser.
        </p>
      </LegalSection>
      <LegalSection title="Usage analytics">
        <p>
          We use Vercel Web Analytics, which works without cookies. It counts anonymous page views and a few demo events,
          such as &ldquo;demo opened&rdquo; or &ldquo;statement exported&rdquo;, with the link source (for example{" "}
          <code className="order-id text-sm">?src=</code>). We use them to see whether the demo is useful. They contain no
          name, email or file contents.
        </p>
        <p>
          The same events are also sent, with a random per-tab ID, to the site&apos;s own event endpoint. The ID lives in
          your browser&apos;s session storage and disappears when you close the tab. On the public demo that endpoint has
          no storage, so nothing is kept there.
        </p>
      </LegalSection>
      <LegalSection title="Cookies">
        <p>
          We don&apos;t set cookies for tracking or advertising. If we add a functional cookie later, we&apos;ll list it
          here.
        </p>
      </LegalSection>
      <LegalSection title="Early-access list">
        <p>
          The list is closed. We are not collecting emails. If it opens, this page will say what we collect and why
          before any form goes live.
        </p>
      </LegalSection>
      <LegalSection title="Hosting">
        <p>
          Our host, Vercel, processes standard request logs, such as IP address and user agent, to run the site.
        </p>
      </LegalSection>
      <LegalSection title="No selling, no sharing">
        <p>We don&apos;t sell data or share it with advertisers.</p>
      </LegalSection>
      <LegalSection title="Contact">
        <p>{LEGAL_CONTACT}</p>
      </LegalSection>
    </LegalPage>
  );
}
