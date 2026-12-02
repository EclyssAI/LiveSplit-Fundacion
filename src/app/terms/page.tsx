import type { Metadata } from "next";
import { LEGAL_CONTACT, LegalPage, LegalSection } from "@/components/landing/LegalPage";
import { BRAND_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: `Terms of use — ${BRAND_NAME}`,
  description: `Terms of use for the ${BRAND_NAME} pre-launch prototype.`,
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use">
      <LegalSection title="1. Prototype">
        <p>
          {BRAND_NAME} is a pre-launch prototype provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;, without
          warranties. Features may change or stop at any time. The public demo runs on synthetic sample data only.
        </p>
      </LegalSection>
      <LegalSection title="2. Your numbers, your responsibility">
        <p>
          {BRAND_NAME} calculates from the data you provide. Check every statement before you share it or pay anyone.
          Statements marked NOT FINAL depend on missing information.
        </p>
      </LegalSection>
      <LegalSection title="3. No financial, accounting, tax or legal advice">
        <p>Nothing in {BRAND_NAME} is advice. Ask a qualified professional.</p>
      </LegalSection>
      <LegalSection title="4. We don't move money">
        <p>
          {BRAND_NAME} doesn&apos;t send, hold or receive payments. Payouts you record are your own records. Nothing is
          charged during the prototype; $9.99/month is a planned price, and the early-access list is closed for now.
        </p>
      </LegalSection>
      <LegalSection title="5. Not affiliated with Whatnot">
        <p>
          {BRAND_NAME} is an independent tool. It is not affiliated with, endorsed by or sponsored by Whatnot, Inc.
          Whatnot is a trademark of its owner. We refer to it only to describe the reports you download.
        </p>
      </LegalSection>
      <LegalSection title="6. Acceptable use">
        <p>Don&apos;t upload data you&apos;re not allowed to process. Don&apos;t attempt to break or overload the service.</p>
      </LegalSection>
      <LegalSection title="7. Limitation of liability">
        <p>
          To the extent the law allows, the operator of {BRAND_NAME} is not liable for losses arising from use of the
          prototype.
        </p>
      </LegalSection>
      <LegalSection title="8. Changes and contact">
        <p>We&apos;ll update this page when the terms change.</p>
        <p>{LEGAL_CONTACT}</p>
      </LegalSection>
    </LegalPage>
  );
}
