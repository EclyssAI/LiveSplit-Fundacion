"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { OverviewScreen } from "@/components/app/OverviewScreen";
import { PageSkeleton } from "@/components/app/AppShell";
import { startDemo, useWorkspace } from "@/lib/workspace-store";

/**
 * /app?demo=1            → load the sample workspace when empty, then drop the query.
 * /app?demo=1&open=marcus → same, then open Marcus's statement (late-refund clawback) directly.
 */
function Overview() {
  const params = useSearchParams();
  const router = useRouter();
  const { ready, workspace } = useWorkspace();
  const wantsDemo = params.get("demo") === "1";
  const open = params.get("open");
  const started = useRef(false);
  const navigated = useRef(false);
  const [demoError, setDemoError] = useState<string | null>(null);
  const hasLines = workspace.lines.length > 0;

  // Start the demo once, only into an empty workspace (never over a seller's own data).
  useEffect(() => {
    if (!wantsDemo || !ready || started.current || hasLines) return;
    started.current = true;
    void startDemo().then((r) => {
      if (!r.ok) setDemoError(r.error);
    });
  }, [wantsDemo, ready, hasLines]);

  // Once there is data, leave the ?demo URL (optionally straight to the requested statement).
  useEffect(() => {
    if (!wantsDemo || !ready || !hasLines || navigated.current) return;
    navigated.current = true;
    const marcus = open === "marcus" ? workspace.consignors.find((c) => c.tag === "MR") : undefined;
    router.replace(marcus ? `/app/consignors/${marcus.id}` : "/app");
  }, [wantsDemo, ready, hasLines, open, workspace.consignors, router]);

  return <OverviewScreen demoLoading={wantsDemo && !demoError} demoError={demoError} />;
}

export default function OverviewPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Overview />
    </Suspense>
  );
}
