import type { Metadata } from "next";
import { SalesScreen } from "@/components/app/SalesScreen";

export const metadata: Metadata = { title: "Sales — LiveSplit" };

export default function Page() {
  return <SalesScreen />;
}
