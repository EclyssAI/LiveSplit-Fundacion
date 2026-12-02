import type { Metadata } from "next";
import { BRAND_NAME } from "@/lib/brand";
import { StatementScreen } from "@/components/app/StatementScreen";

export const metadata: Metadata = { title: `Consignor statement — ${BRAND_NAME}` };

export default function Page() {
  return <StatementScreen />;
}
