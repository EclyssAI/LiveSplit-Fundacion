import type { Metadata } from "next";
import { StatementScreen } from "@/components/app/StatementScreen";

export const metadata: Metadata = { title: "Consignor statement — LiveSplit" };

export default function Page() {
  return <StatementScreen />;
}
