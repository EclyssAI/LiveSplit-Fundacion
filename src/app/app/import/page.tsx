import type { Metadata } from "next";
import { BRAND_NAME } from "@/lib/brand";
import { ImportScreen } from "@/components/app/ImportScreen";

export const metadata: Metadata = { title: `Import — ${BRAND_NAME}` };

export default function Page() {
  return <ImportScreen />;
}
