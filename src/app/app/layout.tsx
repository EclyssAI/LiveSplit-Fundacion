import type { Metadata } from "next";
import { BRAND_NAME } from "@/lib/brand";
import { AppShell } from "@/components/app/AppShell";

export const metadata: Metadata = {
  title: `Workspace — ${BRAND_NAME}`,
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
