import type { Metadata } from "next";
import { BRAND_NAME } from "@/lib/brand";
import { ConsignorsScreen } from "@/components/app/ConsignorsScreen";

export const metadata: Metadata = { title: `Consignors — ${BRAND_NAME}` };

export default function Page() {
  return <ConsignorsScreen />;
}
