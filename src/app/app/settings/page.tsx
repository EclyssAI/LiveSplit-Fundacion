import type { Metadata } from "next";
import { SettingsScreen } from "@/components/app/SettingsScreen";

export const metadata: Metadata = { title: "Settings — LiveSplit" };

export default function Page() {
  return <SettingsScreen />;
}
