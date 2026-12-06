import React, { Suspense } from "react";
import { UtilitySidebarShell } from "@/components/shell/UtilitySidebarShell";

export default function ToolsLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-12 text-sm text-muted">
          Loading WhatsInPolicy workspace...
        </div>
      }
    >
      <UtilitySidebarShell>{children}</UtilitySidebarShell>
    </Suspense>
  );
}
