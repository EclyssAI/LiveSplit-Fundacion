import type { Metadata } from "next";
import { BRAND_NAME } from "@/lib/brand";
import { SalesScreen } from "@/components/app/SalesScreen";

export const metadata: Metadata = { title: `Sales — ${BRAND_NAME}` };

export default function Page() {
  return <SalesScreen />;
}
