import { createFileRoute, Link } from "@tanstack/react-router";
import { Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/PageHeader";
import { VoicePicker } from "@/components/app/VoicePicker";
import { VOICES } from "@/lib/voices";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/_app/voices")({
  head: () =>
    pageHead(
      "Voice Library",
      "Browse and listen to every Sarvam Bulbul voice, filtered by gender and language.",
    ),
  component: VoicesPage,
});

function VoicesPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Voice Library"
        description={`${VOICES.length} Sarvam Bulbul voices across V3 and V4 Flash. Listen before you choose.`}
      >
        <Button variant="hero" asChild>
          <Link to="/agent-builder">
            <Bot /> Build an agent with a voice
          </Link>
        </Button>
      </PageHeader>
      <div className="rounded-2xl border bg-card p-4">
        <VoicePicker maxHeightClass="max-h-[70vh]" />
      </div>
    </div>
  );
}
