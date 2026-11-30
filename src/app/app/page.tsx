"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { OverviewScreen } from "@/components/app/OverviewScreen";
import { PageSkeleton } from "@/components/app/AppShell";
import { startDemo, useWorkspace } from "@/lib/workspace-store";

/** /app?demo=1 → load the sample workspace when empty, then drop the query. */
function Overview() {
  const params = useSearchParams();
  const router = useRouter();
  const { ready, workspace } = useWorkspace();
  const wantsDemo = params.get("demo") === "1";
  const started = useRef(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  useEffect(() => {
    if (!wantsDemo || !ready || started.current) return;
    started.current = true;
    if (workspace.lines.length > 0) {
      router.replace("/app");
      return;
    }
    void startDemo().then((r) => {
      if (!r.ok) setDemoError(r.error);
      router.replace("/app");
    });
  }, [wantsDemo, ready, workspace.lines.length, router]);

  return <OverviewScreen demoLoading={wantsDemo && !demoError} demoError={demoError} />;
}

export default function OverviewPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Overview />
    </Suspense>
  );
}
