import type { Metadata } from "next";
import { BRAND_NAME } from "@/lib/brand";
import { SettingsScreen } from "@/components/app/SettingsScreen";

export const metadata: Metadata = { title: `Settings — ${BRAND_NAME}` };

export default function Page() {
  return <SettingsScreen />;
}
