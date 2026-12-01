import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { prefersReducedMotion } from "@/components/ui/agent-motion";
import { cn } from "@/lib/utils";

/* ─────────────────────────────────────────────────────────
 * WAVEFORM SCRUBBER WITH PIN PLAYHEAD (Nitish Khagwal / Damn Good UI)
 * - 72 deterministic vertical bars (#cfcdd9 unplayed -> #27272a left of pin)
 * - Pin playhead overhangs track top/bottom with map-pin head lifting scale(1 -> 1.1) 120ms cubic-bezier(0.34,1.4,0.64,1)
 * - Grab pauses audio & morphs Play <-> Pause SVG d over 100ms; release resumes if previously playing
 * - Keyboard slider arrows +/-1s, Page +/-5s, Home/End, Space
 * ───────────────────────────────────────────────────────── */

const BAR_COUNT = 72;
const PAUSE_PATH = "M3 2L6.5 2L6.5 14L3 14Z M9.5 2L13 2L13 14L9.5 14Z";
const PLAY_PATH = "M3.5 2L8.5 5L8.5 11L3.5 14Z M8.5 5L13.5 8L13.5 8L8.5 11Z";

function buildBars(seedKey: string): number[] {
  let seed = 7;
  for (let i = 0; i < seedKey.length; i++) {
    seed = (seed * 31 + seedKey.charCodeAt(i)) % 2147483647;
  }
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: BAR_COUNT }, (_, i) => {
    const env = 0.45 + 0.55 * Math.abs(Math.sin(i / 7));
    return Math.round(8 + rnd() * 28 * env);
  });
}

export function WaveformPinPlayer({
  seedKey,
  label,
  durationSeconds = 42,
  src,
  loading,
  onRequestLoad,
  downloadUrl,
  downloadFilename,
}: {
  seedKey: string;
  label: string;
  durationSeconds?: number;
  src: string | null;
  loading?: boolean;
  onRequestLoad?: () => Promise<string | null> | void;
  downloadUrl?: string | null;
  downloadFilename?: string;
}) {
  const playerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const waveRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const [total, setTotal] = useState(() => Math.max(1, Math.round(durationSeconds || 42)));
  const [currentTime, setCurrentTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [pinX, setPinX] = useState(14);
  const wasPlayingRef = useRef(false);
  const wantPlayOnLoadRef = useRef(false);

  const bars = useMemo(() => buildBars(seedKey), [seedKey]);

  const updatePinLayout = (timeVal: number, totalVal: number) => {
    const player = playerRef.current;
    const wave = waveRef.current;
    if (!player || !wave) return;
    const pRect = player.getBoundingClientRect();
    const wRect = wave.getBoundingClientRect();
    if (wRect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, timeVal / Math.max(1, totalVal)));
    setPinX(wRect.left - pRect.left + ratio * wRect.width);
  };

  useEffect(() => {
    updatePinLayout(currentTime, total);
  }, [currentTime, total]);

  useEffect(() => {
    const onResize = () => updatePinLayout(currentTime, total);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [currentTime, total]);

  useEffect(() => {
    if (!src || !wantPlayOnLoadRef.current) return;
    wantPlayOnLoadRef.current = false;
    const audio = audioRef.current;
    if (!audio) return;
    void audio.play().catch(() => {});
  }, [src]);

  async function togglePlayback() {
    if (!src) {
      wantPlayOnLoadRef.current = true;
      await onRequestLoad?.();
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      await audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }

  function seekToClientX(clientX: number) {
    const wave = waveRef.current;
    if (!wave) return;
    const wRect = wave.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - wRect.left) / Math.max(1, wRect.width)));
    const next = ratio * total;
    setCurrentTime(next);
    if (audioRef.current) audioRef.current.currentTime = next;
  }

  const litCount = Math.round((currentTime / Math.max(1, total)) * BAR_COUNT);
  const remaining = Math.max(0, Math.ceil(total - currentTime));
  const reduce = prefersReducedMotion();

  return (
    <div
      ref={playerRef}
      className={cn(
        "relative w-full max-w-[440px] select-none rounded-[16px] bg-[#ecece8] px-1.5 pb-1.5 text-[#0a0a0a] shadow-[inset_0_0_0_1px_rgba(10,10,10,0.08)]",
        dragging && "cursor-grabbing",
      )}
    >
      <audio
        ref={audioRef}
        src={src ?? undefined}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setTotal(d);
        }}
        onTimeUpdate={(e) => {
          if (!dragging) setCurrentTime(e.currentTarget.currentTime);
        }}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setCurrentTime(0);
        }}
      />

      {/* Compact Header Bar */}
      <div className="flex h-[38px] items-center gap-2 pl-1.5 pr-2 text-xs">
        <button
          type="button"
          onClick={() => void togglePlayback()}
          aria-label={playing ? "Pause recording" : "Play recording"}
          disabled={loading}
          className="grid size-7 shrink-0 place-items-center rounded-[8px] text-[#0a0a0a] transition hover:bg-black/[0.06] focus-visible:outline-2 focus-visible:outline-[#0a0a0a]"
        >
          {loading ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <svg viewBox="0 0 16 16" className="size-3.5 fill-current" aria-hidden="true">
              <path
                d={playing ? PAUSE_PATH : PLAY_PATH}
                style={{
                  transition: reduce ? "none" : "d 100ms cubic-bezier(0.2, 0.8, 0.2, 1)",
                }}
              />
            </svg>
          )}
        </button>

        <span className="min-w-0 truncate font-medium text-[#26251e]">{label}</span>

        <div className="ml-auto flex items-center gap-2">
          <span className="font-mono text-[11px] font-medium tabular-nums text-[#5c5c5c]">
            {remaining}s
          </span>
          {downloadUrl && (
            <a
              href={downloadUrl}
              download={downloadFilename ?? `recording-${seedKey}.wav`}
              aria-label="Download recording"
              className="grid size-6 place-items-center rounded-md text-[#5c5c5c] transition hover:bg-black/[0.06] hover:text-[#0a0a0a]"
            >
              <Download className="size-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* White Waveform Track */}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={`Seek ${label}`}
        aria-valuemin={0}
        aria-valuemax={Math.round(total)}
        aria-valuenow={Math.round(currentTime)}
        aria-valuetext={`${Math.round(currentTime)} of ${Math.round(total)} seconds, ${remaining} seconds left`}
        onPointerDown={(e) => {
          e.stopPropagation();
          if (!src && !loading) {
            void onRequestLoad?.();
          }
          setDragging(true);
          wasPlayingRef.current = playing;
          if (playing) audioRef.current?.pause();
          e.currentTarget.setPointerCapture?.(e.pointerId);
          seekToClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (dragging) seekToClientX(e.clientX);
        }}
        onPointerUp={() => {
          if (!dragging) return;
          setDragging(false);
          if (wasPlayingRef.current) void audioRef.current?.play().catch(() => {});
        }}
        onPointerCancel={() => setDragging(false)}
        onKeyDown={(e) => {
          const steps: Record<string, number> = {
            ArrowRight: 1,
            ArrowUp: 1,
            ArrowLeft: -1,
            ArrowDown: -1,
            PageUp: 5,
            PageDown: -5,
          };
          if (e.key in steps) {
            e.preventDefault();
            const next = Math.max(0, Math.min(total, currentTime + steps[e.key]!));
            setCurrentTime(next);
            if (audioRef.current) audioRef.current.currentTime = next;
          } else if (e.key === "Home") {
            e.preventDefault();
            setCurrentTime(0);
            if (audioRef.current) audioRef.current.currentTime = 0;
          } else if (e.key === "End") {
            e.preventDefault();
            setCurrentTime(total);
            if (audioRef.current) audioRef.current.currentTime = total;
          } else if (e.key === " ") {
            e.preventDefault();
            void togglePlayback();
          }
        }}
        className="relative h-14 cursor-pointer touch-none rounded-[11px] bg-white shadow-[0_1px_2px_rgba(10,10,10,0.06)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0a0a0a]"
      >
        <div ref={waveRef} className="absolute inset-y-0 inset-x-3 flex items-center justify-between" aria-hidden="true">
          {bars.map((height, idx) => (
            <i
              key={idx}
              style={{ height: `${height}px` }}
              className={cn(
                "w-[2px] rounded-[1px]",
                idx < litCount ? "bg-[#0a0a0a]" : "bg-[#cfcdd9]",
              )}
            />
          ))}
        </div>
      </div>

      {/* Pin Playhead overhanging top and bottom with map-pin head */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-2.5 bottom-0 left-0 w-6 -ml-3"
        style={{ transform: `translateX(${pinX}px)` }}
      >
        <span className="absolute bottom-0 left-1/2 top-[16px] w-[3px] -ml-[1.5px] rounded-[2px] bg-[#0a0a0a]" />
        <div
          className="absolute left-1/2 top-0 h-[20px] w-[18px] -ml-[9px]"
          style={{
            transformOrigin: "50% 100%",
            transform: dragging && !reduce ? "scale(1.1)" : "scale(1)",
            filter:
              dragging && !reduce
                ? "drop-shadow(0 6px 8px rgba(0,0,0,0.28))"
                : "drop-shadow(0 2px 3px rgba(0,0,0,0.18))",
            transition: reduce
              ? "none"
              : "transform 120ms cubic-bezier(0.34, 1.4, 0.64, 1), filter 120ms cubic-bezier(0.34, 1.4, 0.64, 1)",
          }}
        >
          <svg viewBox="0 0 20 22" className="block size-full fill-[#0a0a0a]">
            <path d="M3 0h14a3 3 0 0 1 3 3v9.6a3 3 0 0 1-1 2.2l-6 5.6a3 3 0 0 1-4 0l-6-5.6a3 3 0 0 1-1-2.2V3a3 3 0 0 1 3-3z" />
          </svg>
        </div>
      </div>
    </div>
  );
}
