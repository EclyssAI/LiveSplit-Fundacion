import type { Metadata } from "next";
import { ImportScreen } from "@/components/app/ImportScreen";

export const metadata: Metadata = { title: "Import — LiveSplit" };

export default function Page() {
  return <ImportScreen />;
}
