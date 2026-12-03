"use client";

import { NodeMap } from "@/components/NodeMap";
import { Loading, PastorBar, Shell, Stepper } from "@/components/ui";
import { churchOf, useSeedwork } from "@/lib/store";
import { useRouter } from "next/navigation";

export default function MapPage() {
  const router = useRouter();
  const app = useSeedwork();
  const bucket = churchOf(app.churches, app.profile?.churchId);
  if (!app.ready) return <Loading />;
  if (!app.profile || !bucket) return <Loading label="No church on this phone" />;

  return (
    <Shell wide>
      <div className="space-y-4">
        <Stepper current={1} />
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-moss">See the links</p>
          <h1 className="font-serif text-4xl">Every voice, and the hurt it belongs to</h1>
          <p className="mt-2 max-w-2xl text-ink/75">
            Large marks are problems. Small marks are people. The companion grouped them. It does not tell you what to do.
          </p>
        </div>
        <NodeMap nodes={bucket.nodes} posts={bucket.posts} onOpen={(id) => router.push(`/pastor/problem/${id}`)} />
        <PastorBar current="map" />
      </div>
    </Shell>
  );
}
