import { Compass } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { HubEmbedFrame } from "@/components/HubEmbedFrame";
import { ICON_ONLY_RUBRIC_NAMES } from "@/lib/rubricNames";

const HUB_NAME = ICON_ONLY_RUBRIC_NAMES["/hub-gare"];

export default function HubGare() {
  return (
    <PageShell>
      <section className="container mx-auto px-3 sm:px-4 lg:px-8 pt-6 sm:pt-8 pb-5" data-testid="hub-gare-section">
        <h1 className="mb-4 flex items-center gap-3 font-display text-2xl font-bold text-foreground">
          <Compass className="h-7 w-7 text-white" aria-hidden="true" />
          <span className="sr-only">{HUB_NAME}</span>
        </h1>
        <HubEmbedFrame src="/hub/train-station" title={HUB_NAME} heightClassName="h-[620px] md:h-[780px]" testId="hub-gare" />
      </section>
    </PageShell>
  );
}
