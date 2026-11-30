import type { Metadata } from "next";
import { ConsignorsScreen } from "@/components/app/ConsignorsScreen";

export const metadata: Metadata = { title: "Consignors — LiveSplit" };

export default function Page() {
  return <ConsignorsScreen />;
}
