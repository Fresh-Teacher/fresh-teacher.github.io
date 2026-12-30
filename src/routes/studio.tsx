import { lazy, Suspense, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

// Loaded only here, so visitors never download the management screens.
const StudioApp = lazy(() => import("@/studio/App"));

export const Route = createFileRoute("/studio")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [{ title: "Fresh TV Studio" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: StudioPage,
});

function StudioPage() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
  }, []);
  const wait = <p style={{ padding: 40, textAlign: "center" }}>Opening the Studio…</p>;
  return ready ? (
    <Suspense fallback={wait}>
      <StudioApp />
    </Suspense>
  ) : (
    wait
  );
}
