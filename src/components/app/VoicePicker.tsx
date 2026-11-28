import { useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, Pause, Play, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  filterVoices,
  languageLabel,
  VOICES,
  VOICE_LANGUAGES,
  type Voice,
  type VoiceGender,
} from "@/lib/voices";
import { previewVoice } from "@/lib/voices.functions";

const PAGE_SIZE = 24;

/** One shared <audio> so only one preview plays at a time. */
let currentAudio: HTMLAudioElement | null = null;

export function VoicePlayButton({ voice, languageCode }: { voice: Voice; languageCode: string }) {
  const preview = useServerFn(previewVoice);
  const [state, setState] = useState<"idle" | "loading" | "playing">("idle");
  const cache = useRef<string | null>(null);

  async function toggle() {
    if (state === "playing") {
      currentAudio?.pause();
      setState("idle");
      return;
    }
    try {
      setState("loading");
      if (!cache.current || !cache.current.startsWith(`${languageCode}|`)) {
        // Previews are generated once, stored, and served as a plain file URL (fast and CDN-cached for everyone).
        let result: Awaited<ReturnType<typeof preview>>;
        try {
          result = await preview({ data: { voiceId: voice.id, languageCode } });
        } catch (firstError) {
          // One quick retry for a dropped connection; real errors (rate limit, bad voice) are shown as they are.
          if (!(firstError instanceof TypeError)) throw firstError;
          result = await preview({ data: { voiceId: voice.id, languageCode } });
        }
        cache.current = `${languageCode}|${result.url}`;
      }
      currentAudio?.pause();
      const audio = new Audio(cache.current.slice(languageCode.length + 1));
      currentAudio = audio;
      audio.onended = () => setState("idle");
      audio.onpause = () => setState("idle");
      await audio.play();
      setState("playing");
    } catch (error) {
      setState("idle");
      toast.error(error instanceof Error ? error.message : "Could not play this voice");
    }
  }

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      onClick={() => void toggle()}
      aria-label={`${state === "playing" ? "Stop" : "Play"} ${voice.speaker} preview`}
      disabled={state === "loading"}
    >
      {state === "loading" ? (
        <Loader2 className="animate-spin" />
      ) : state === "playing" ? (
        <Pause />
      ) : (
        <Play />
      )}
      {state === "playing" ? "Stop" : "Listen"}
    </Button>
  );
}

export function VoicePicker({
  selectedId,
  onSelect,
  initialGender = "all",
  initialLanguage = "hi-IN",
  maxHeightClass = "max-h-[28rem]",
}: {
  selectedId?: string | null;
  onSelect?: (voice: Voice, languageCode: string) => void;
  initialGender?: VoiceGender | "all";
  initialLanguage?: string;
  maxHeightClass?: string;
}) {
  const [gender, setGender] = useState<VoiceGender | "all">(initialGender);
  const [language, setLanguage] = useState(initialLanguage);
  const [model, setModel] = useState<"all" | Voice["model"]>("all");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const allMatches = useMemo(
    () => filterVoices(VOICES, { gender, language, model, query }),
    [gender, language, model, query],
  );
  // Render a page at a time so the list appears instantly even with 200+ voices.
  const voices = allMatches.slice(0, limit);
  useEffect(() => setLimit(PAGE_SIZE), [gender, language, model, query]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Tabs value={gender} onValueChange={(value) => setGender(value as VoiceGender | "all")}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="male">Male</TabsTrigger>
            <TabsTrigger value="female">Female</TabsTrigger>
          </TabsList>
        </Tabs>
        <Select value={language} onValueChange={setLanguage}>
          <SelectTrigger className="w-44" aria-label="Language">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {VOICE_LANGUAGES.map((lang) => (
              <SelectItem key={lang.code} value={lang.code}>
                {lang.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={model} onValueChange={(value) => setModel(value as "all" | Voice["model"])}>
          <SelectTrigger className="w-44" aria-label="Voice pack">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All voice packs</SelectItem>
            <SelectItem value="bulbul:v3">Classic voices</SelectItem>
            <SelectItem value="bulbul:v4-flash">Flash voices</SelectItem>
          </SelectContent>
        </Select>
        <div className="relative min-w-40 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search voices"
            className="pl-8"
            aria-label="Search voices"
          />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        {allMatches.length} voice{allMatches.length === 1 ? "" : "s"} in {languageLabel(language)}.
        Gender is inferred from the speaker name; press Listen to confirm.
      </p>
      <div className={`grid gap-2 overflow-y-auto pr-1 sm:grid-cols-2 ${maxHeightClass}`}>
        {voices.map((voice) => {
          const selected = selectedId === voice.id;
          return (
            <div
              key={voice.id}
              className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${selected ? "border-primary bg-primary/5" : "bg-card"}`}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{voice.speaker}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  <Badge variant="secondary" className="capitalize">
                    {voice.gender === "unspecified" ? "voice" : voice.gender}
                  </Badge>
                  <Badge variant="outline">{voice.model === "bulbul:v3" ? "Classic" : "Flash"}</Badge>
                  <span className="truncate text-xs text-muted-foreground">{voice.style}</span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <VoicePlayButton voice={voice} languageCode={language} />
                {onSelect && (
                  <Button
                    type="button"
                    size="sm"
                    variant={selected ? "default" : "secondary"}
                    onClick={() => onSelect(voice, language)}
                  >
                    {selected ? <Check /> : null}
                    {selected ? "Selected" : "Use"}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
        {allMatches.length > voices.length && (
          <div className="col-span-full flex justify-center py-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setLimit((current) => current + PAGE_SIZE)}
            >
              Show more ({allMatches.length - voices.length} left)
            </Button>
          </div>
        )}
        {!voices.length && (
          <p className="col-span-full py-8 text-center text-sm text-muted-foreground">
            No voices match these filters.
          </p>
        )}
      </div>
    </div>
  );
}
