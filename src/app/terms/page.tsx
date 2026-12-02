import type { Metadata } from "next";
import { LEGAL_CONTACT, LegalPage, LegalSection } from "@/components/landing/LegalPage";
import { BRAND_NAME, PROPOSED_PRICE } from "@/lib/brand";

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
      <LegalSection title="8. ShowSplit Pro subscription (not on sale yet)">
        <p>
          {BRAND_NAME} Pro is not on sale today and nothing is charged. When it opens, these terms apply to it:
        </p>
        <p>
          <strong>Price and billing.</strong> {PROPOSED_PRICE} per month in US dollars, charged through Stripe&apos;s hosted checkout.
          We never see or store your full card number. Taxes, if any apply, will be shown at checkout.
        </p>
        <p>
          <strong>Renewal.</strong> The subscription renews automatically every month on the same day until you cancel. If a renewal
          payment fails, Stripe retries it and Pro access pauses until the payment goes through or you update your card.
        </p>
        <p>
          <strong>Cancellation.</strong> Cancel anytime from &ldquo;Manage subscription&rdquo; on your account page. You keep Pro
          access until the end of the month you already paid for; you won&apos;t be charged again.
        </p>
        <p>
          <strong>Refunds.</strong> Partial months aren&apos;t refunded when you cancel. If you were charged by mistake or twice, contact
          us within 30 days and we&apos;ll refund that charge in full. A refunded payment ends Pro access for that period.
        </p>
        <p>
          <strong>Payment disputes.</strong> While a chargeback is open, Pro access is paused. It&apos;s restored if the dispute is
          resolved in our favour. Your saved data is not deleted because of a dispute.
        </p>
      </LegalSection>
      <LegalSection title="9. Changes and contact">
        <p>We&apos;ll update this page when the terms change.</p>
        <p>{LEGAL_CONTACT}</p>
      </LegalSection>
    </LegalPage>
  );
}
