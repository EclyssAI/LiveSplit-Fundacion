import type { Metadata } from "next";
import { AccountPanel } from "@/components/account/AccountPanel";
import { LegalPage } from "@/components/landing/LegalPage";
import { BRAND_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: `Account — ${BRAND_NAME}`,
  robots: { index: false },
};
export const dynamic = "force-dynamic";

/** Account + ShowSplit Pro. Everything here is OFF unless ACCOUNTS_ENABLED=1 (and CHECKOUT_ENABLED=1 to sell). */
export default function AccountPage() {
  const accounts = process.env.ACCOUNTS_ENABLED === "1" && (process.env.DB_DRIVER === "pglite" || !!process.env.DATABASE_URL);
  return (
    <LegalPage title={`${BRAND_NAME} Pro`} showUpdated={false}>
      <AccountPanel accountsOpen={accounts} />
    </LegalPage>
  );
}
