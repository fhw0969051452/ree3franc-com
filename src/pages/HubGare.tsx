import { PageShell } from "@/components/PageShell";
import { HubEmbedFrame } from "@/components/HubEmbedFrame";

export default function HubGare() {
  return (
    <PageShell>
      <section className="container mx-auto px-3 sm:px-4 lg:px-8 pt-6 sm:pt-8 pb-5" data-testid="hub-gare-section">
        <h1 className="font-display text-2xl font-bold text-foreground mb-4">Hub 3D</h1>
        <HubEmbedFrame src="/hub/train-station" title="Hub 3D" heightClassName="h-[620px] md:h-[780px]" testId="hub-gare" />
      </section>
    </PageShell>
  );
}