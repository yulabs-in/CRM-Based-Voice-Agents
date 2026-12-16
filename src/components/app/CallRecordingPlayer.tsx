import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { WaveformPinPlayer } from "@/components/ui/waveform-pin-player";
import { getCallRecordingPlaybackUrl } from "@/lib/recordings.functions";

export function CallRecordingPlayer({
  callId,
  autoLoad = false,
  durationSeconds,
  label = "Call recording",
}: {
  callId: string;
  autoLoad?: boolean;
  durationSeconds?: number | null;
  label?: string;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const getUrl = useServerFn(getCallRecordingPlaybackUrl);

  async function load(): Promise<string | null> {
    if (url) return url;
    if (loading) return null;
    setLoading(true);
    try {
      const result = await getUrl({ data: { callId } });
      setUrl(result.url);
      return result.url;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not open this recording");
      return null;
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (autoLoad) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoLoad, callId]);

  return (
    <WaveformPinPlayer
      seedKey={callId}
      label={label}
      durationSeconds={durationSeconds && durationSeconds > 0 ? durationSeconds : 42}
      src={url}
      loading={loading}
      onRequestLoad={load}
      downloadUrl={url}
      downloadFilename={`call-${callId}.wav`}
    />
  );
}
