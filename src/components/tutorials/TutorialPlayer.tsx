import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { TUTORIALS, type Scene, type TutorialId } from "./tutorials";

/**
 * Animated product walkthrough. Each scene is drawn from its progress (0..1),
 * so every frame is deterministic and pausing / jumping between steps is exact.
 */
export function TutorialPlayer({
  id,
  className,
  captions = true,
}: {
  id: TutorialId;
  className?: string;
  captions?: boolean;
}) {
  const tutorial = TUTORIALS[id];
  const scenes = tutorial.scenes;
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [inView, setInView] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef(false);

  // Autoplay once when scrolled into view, unless the viewer prefers reduced motion.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!inView || startedRef.current) return;
    startedRef.current = true;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) setPlaying(true);
    else setProgress(1);
  }, [inView]);

  useEffect(() => {
    if (!playing || !inView) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      setProgress((p) => {
        const next = p + dt / scenes[index].ms;
        if (next >= 1) {
          if (index < scenes.length - 1) {
            setIndex(index + 1);
            return 0;
          }
          setPlaying(false);
          return 1;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, inView, index, scenes]);

  const finished = index === scenes.length - 1 && progress >= 1;
  const scene = scenes[index];

  function toggle() {
    if (finished) {
      setIndex(0);
      setProgress(0);
      setPlaying(true);
      return;
    }
    setPlaying((v) => !v);
  }
  function jump(i: number) {
    setIndex(i);
    setProgress(0);
    setPlaying(true);
  }

  return (
    <figure
      ref={rootRef}
      className={cn("not-prose mt-6 overflow-hidden rounded-2xl border border-black/10 bg-[#f7f7f4] shadow-sm", className)}
    >
      {/* Stage */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-b from-[#efefea] to-[#e6e6e0] sm:aspect-video">
        <div className="absolute inset-3 overflow-hidden rounded-xl border border-black/10 bg-white shadow-[0_8px_30px_rgba(0,0,0,0.08)] sm:inset-6">
          <div className="flex h-7 items-center gap-1.5 border-b border-black/[0.06] bg-[#f7f7f4] px-3">
            <span className="size-2 rounded-full bg-[#ff5f57]" />
            <span className="size-2 rounded-full bg-[#febc2e]" />
            <span className="size-2 rounded-full bg-[#28c840]" />
            <span className="ml-2 truncate font-mono text-[10px] text-[#8a8a8a]">{scene.path}</span>
          </div>
          <div className={cn("relative h-[calc(100%-1.75rem)] p-3 sm:p-5", captions && "pb-9 sm:pb-12")}>
            <SceneView scene={scene} p={progress} />
          </div>
        </div>

        {/* Caption */}
        {captions && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-3 sm:p-5">
          <p
            key={index}
            className="tutorial-caption max-w-[92%] rounded-full bg-[#0a0a0a]/85 px-3 py-1.5 text-center text-[11px] font-medium text-white backdrop-blur sm:text-[13px]"
          >
            {scene.caption}
          </p>
        </div>
        )}

        {!playing && !finished && progress === 0 && index === 0 && (
          <button
            type="button"
            onClick={toggle}
            aria-label={`Play tutorial: ${tutorial.title}`}
            className="absolute inset-0 grid place-items-center bg-black/5 transition hover:bg-black/10"
          >
            <span className="grid size-14 place-items-center rounded-full bg-[#0a0a0a] text-white shadow-lg">
              <Play className="ml-0.5 size-5" />
            </span>
          </button>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3 border-t border-black/[0.06] px-3 py-2.5 sm:px-4">
        <button
          type="button"
          onClick={toggle}
          aria-label={finished ? "Replay" : playing ? "Pause" : "Play"}
          className="grid size-8 shrink-0 place-items-center rounded-full bg-[#0a0a0a] text-white transition hover:bg-[#2a2a2a]"
        >
          {finished ? <RotateCcw className="size-3.5" /> : playing ? <Pause className="size-3.5" /> : <Play className="ml-0.5 size-3.5" />}
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-[#0a0a0a]">{tutorial.title}</p>
          <div className="mt-1.5 flex gap-1" role="tablist" aria-label="Tutorial steps">
            {scenes.map((s, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Step ${i + 1}: ${s.caption}`}
                onClick={() => jump(i)}
                className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-black/10"
              >
                <span
                  className="absolute inset-y-0 left-0 rounded-full bg-[#0a0a0a]"
                  style={{ width: `${i < index ? 100 : i === index ? progress * 100 : 0}%` }}
                />
              </button>
            ))}
          </div>
        </div>
        <span className="hidden shrink-0 font-mono text-[11px] text-[#8a8a8a] sm:inline">
          {index + 1}/{scenes.length}
        </span>
      </div>
    </figure>
  );
}

const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
const seg = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));

function Cursor({ x, y, click }: { x: number; y: number; click?: boolean }) {
  return (
    <div className="pointer-events-none absolute z-20" style={{ left: `${x}%`, top: `${y}%` }}>
      {click && <span className="absolute -left-3 -top-3 size-6 animate-ping rounded-full bg-[#7c5cff]/40" />}
      <svg width="16" height="16" viewBox="0 0 16 16" className="drop-shadow">
        <path d="M1 1l5 14 2-6 6-2z" fill="#0a0a0a" stroke="#fff" strokeWidth="1.2" />
      </svg>
    </div>
  );
}

function SceneView({ scene, p }: { scene: Scene; p: number }) {
  const v = scene.view;
  switch (v.kind) {
    case "chat": {
      const shown = v.messages.filter((_, i) => p >= i / v.messages.length);
      return (
        <div className="flex h-full flex-col justify-end gap-2 overflow-hidden">
          {shown.map((m, i) => {
            const local = seg(p, i / v.messages.length, (i + 0.8) / v.messages.length);
            const text = m.from === "you" ? m.text.slice(0, Math.ceil(m.text.length * local)) : m.text;
            return (
              <div
                key={i}
                className={cn(
                  "tutorial-pop max-w-[80%] rounded-2xl px-3 py-2 text-[11px] leading-snug sm:text-[13px]",
                  m.from === "you" ? "self-end bg-[#0a0a0a] text-white" : "self-start bg-[#f0f0ec] text-[#0a0a0a]",
                )}
              >
                {text}
                {m.from === "you" && local < 1 && <span className="ml-0.5 inline-block h-3 w-px animate-pulse bg-white align-middle" />}
              </div>
            );
          })}
        </div>
      );
    }
    case "grid": {
      const sel = p > 0.65 ? v.select : -1;
      const target = v.select;
      const cols = 3;
      const tx = ((target % cols) + 0.5) * (100 / cols);
      const ty = 18 + Math.floor(target / cols) * 42 + 20;
      const m = ease(seg(p, 0.2, 0.6));
      return (
        <div className="relative h-full">
          <div className="grid h-full grid-cols-3 gap-2 sm:gap-3">
            {v.items.map((item, i) => (
              <div
                key={item.name}
                className={cn(
                  "tutorial-pop flex flex-col items-center justify-center gap-2 rounded-xl border p-2 transition",
                  i === sel ? "border-[#0a0a0a] bg-[#f7f7f4] shadow-md" : "border-black/[0.06]",
                )}
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <div className="flex h-7 items-center gap-[3px] sm:h-9">
                  {[0.45, 0.8, 1, 0.8, 0.45].map((h, b) => (
                    <span
                      key={b}
                      className={cn("w-1 rounded-full sm:w-1.5", item.color, i === sel && "voice-bar")}
                      style={{ height: `${h * 100}%`, animationDelay: `${b * 0.12}s`, animationDuration: "0.6s" }}
                    />
                  ))}
                </div>
                <p className="text-[10px] font-semibold text-[#0a0a0a] sm:text-[12px]">{item.name}</p>
                <p className="hidden text-[9px] text-[#8a8a8a] sm:block">{item.meta}</p>
              </div>
            ))}
          </div>
          <Cursor x={10 + (tx - 10) * m} y={90 + (ty - 90) * m} click={p > 0.6 && p < 0.75} />
        </div>
      );
    }
    case "form": {
      const n = v.fields.length;
      return (
        <div className="relative flex h-full flex-col gap-1 sm:gap-3">
          {v.fields.map((f, i) => {
            const local = seg(p, i / (n + 1), (i + 0.9) / (n + 1));
            return (
              <label key={f.label} className="block">
                <span className="text-[9px] font-medium uppercase tracking-wide text-[#8a8a8a] sm:text-[10px]">{f.label}</span>
                <div
                  className={cn(
                    "mt-0.5 flex h-6 items-center sm:mt-1 rounded-lg border px-2 text-[11px] text-[#0a0a0a] sm:h-8 sm:text-[13px]",
                    local > 0 && local < 1 ? "border-[#7c5cff] ring-2 ring-[#7c5cff]/20" : "border-black/10",
                  )}
                >
                  {f.value.slice(0, Math.ceil(f.value.length * local))}
                </div>
              </label>
            );
          })}
          <div className="mt-auto flex justify-end">
            <span
              className={cn(
                "rounded-lg px-3 py-1.5 text-[11px] font-semibold text-white transition sm:text-[13px]",
                p > n / (n + 1) ? "bg-[#0a0a0a]" : "bg-[#0a0a0a]/30",
                p > 0.93 && "scale-95",
              )}
            >
              {p > 0.96 ? `✓ ${v.done}` : v.submit}
            </span>
          </div>
          {p > n / (n + 1) && <Cursor x={88} y={92} click={p > 0.9} />}
        </div>
      );
    }
    case "kanban": {
      const move = ease(seg(p, 0.35, 0.8));
      return (
        <div className="relative grid h-full grid-cols-3 gap-2 sm:gap-3">
          {v.columns.map((col, ci) => (
            <div key={col.name} className="flex flex-col gap-1.5 rounded-xl bg-[#f7f7f4] p-1.5 sm:p-2">
              <p className="text-[9px] font-semibold uppercase tracking-wide text-[#8a8a8a] sm:text-[10px]">
                {col.name} · {col.cards.length + (ci === v.to && move >= 1 ? 1 : 0) - (ci === v.from && move > 0 ? 1 : 0)}
              </p>
              {col.cards.map((card, i) =>
                ci === v.from && i === 0 ? (
                  <div key={card} className="h-7 rounded-lg border border-dashed border-black/10 sm:h-9" />
                ) : (
                  <div key={card} className="rounded-lg bg-white px-2 py-1.5 text-[10px] font-medium text-[#0a0a0a] shadow-sm sm:text-[12px]">
                    {card}
                  </div>
                ),
              )}
              {ci === v.to && move >= 1 && (
                <div className="tutorial-pop rounded-lg bg-[#0a0a0a] px-2 py-1.5 text-[10px] font-medium text-white sm:text-[12px]">
                  {v.columns[v.from].cards[0]} {v.win && "🎉"}
                </div>
              )}
            </div>
          ))}
          {move < 1 && (
            <div
              className="absolute z-10 w-[30%] rounded-lg bg-white px-2 py-1.5 text-[10px] font-medium text-[#0a0a0a] shadow-lg ring-1 ring-black/10 sm:text-[12px]"
              style={{
                left: `${1 + (v.from + (v.to - v.from) * move) * 33.5}%`,
                top: `${18 + Math.sin(move * Math.PI) * -8}%`,
                rotate: `${Math.sin(move * Math.PI) * 4}deg`,
              }}
            >
              {v.columns[v.from].cards[0]}
            </div>
          )}
          <Cursor x={22 + (v.to - v.from) * 33.5 * move} y={26 - Math.sin(move * Math.PI) * 8} click={p < 0.35} />
        </div>
      );
    }
    case "list": {
      const shown = Math.ceil(p * 1.3 * v.rows.length);
      return (
        <div className="flex h-full flex-col gap-1.5 overflow-hidden">
          <div className="grid grid-cols-[1.4fr_1fr_0.8fr] gap-2 px-2 text-[9px] font-semibold uppercase tracking-wide text-[#8a8a8a] sm:text-[10px]">
            {v.head.map((h) => (
              <span key={h}>{h}</span>
            ))}
          </div>
          {v.rows.slice(0, shown).map((r, i) => (
            <div
              key={i}
              className="tutorial-pop grid grid-cols-[1.4fr_1fr_0.8fr] items-center gap-2 rounded-lg border border-black/[0.06] px-2 py-1.5 text-[10px] text-[#0a0a0a] sm:text-[12px]"
            >
              <span className="truncate font-medium">{r[0]}</span>
              <span className="truncate text-[#5c5c5c]">{r[1]}</span>
              <span
                className={cn(
                  "w-fit rounded-full px-1.5 py-0.5 text-[9px] font-semibold sm:text-[10px]",
                  /live|calling|won|sent|active/i.test(r[2])
                    ? "bg-emerald-100 text-emerald-700"
                    : /blocked|failed|dnc/i.test(r[2])
                      ? "bg-rose-100 text-rose-700"
                      : "bg-black/[0.05] text-[#5c5c5c]",
                )}
              >
                {r[2]}
              </span>
            </div>
          ))}
        </div>
      );
    }
    case "stats": {
      const k = ease(seg(p, 0.05, 0.7));
      return (
        <div className="flex h-full flex-col gap-2 sm:gap-3">
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {v.stats.map((s) => (
              <div key={s.label} className="rounded-xl border border-black/[0.06] p-2 sm:p-3">
                <p className="text-[9px] text-[#8a8a8a] sm:text-[11px]">{s.label}</p>
                <p className="mt-0.5 text-[14px] font-semibold tabular-nums text-[#0a0a0a] sm:text-[20px]">
                  {s.prefix ?? ""}
                  {Math.round(s.value * k).toLocaleString("en-IN")}
                  {s.suffix ?? ""}
                </p>
              </div>
            ))}
          </div>
          <div className="flex flex-1 items-end gap-1 rounded-xl border border-black/[0.06] p-2 sm:gap-1.5 sm:p-3">
            {v.bars.map((b, i) => (
              <span
                key={i}
                className="flex-1 rounded-t bg-gradient-to-t from-[#7c5cff] to-[#b39dff]"
                style={{ height: `${b * ease(seg(p, 0.1 + i * 0.03, 0.6 + i * 0.03)) * 100}%` }}
              />
            ))}
          </div>
        </div>
      );
    }
    case "code": {
      const text = v.code.slice(0, Math.ceil(v.code.length * ease(seg(p, 0, 0.75))));
      return (
        <div className="flex h-full flex-col gap-2">
          <pre className="flex-1 overflow-hidden rounded-xl bg-[#0a0a0a] p-3 font-mono text-[9px] leading-relaxed text-[#e6e6e6] sm:text-[12px]">
            {text}
            <span className="inline-block h-3 w-1.5 animate-pulse bg-white/70 align-middle" />
          </pre>
          {p > 0.8 && (
            <pre className="tutorial-pop overflow-hidden rounded-xl border border-emerald-200 bg-emerald-50 p-2 font-mono text-[9px] text-emerald-800 sm:text-[11px]">
              {v.response}
            </pre>
          )}
        </div>
      );
    }
    case "call": {
      const shown = v.lines.filter((_, i) => p >= (i + 0.3) / (v.lines.length + 0.5));
      return (
        <div className="flex h-full gap-3">
          <div className="flex w-[36%] flex-col items-center justify-center gap-2 rounded-xl bg-[#f7f7f4]">
            <div className="flex h-10 items-center gap-1 sm:h-14">
              {[0.35, 0.6, 0.9, 1, 0.9, 0.6, 0.35].map((h, b) => (
                <span
                  key={b}
                  className="voice-bar w-1.5 rounded-full voice-orb-violet sm:w-2"
                  style={{ height: `${h * 100}%`, animationDelay: `${b * 0.1}s`, animationDuration: "0.7s" }}
                />
              ))}
            </div>
            <p className="text-[11px] font-semibold text-[#0a0a0a] sm:text-[13px]">{v.agent}</p>
            <p className="flex items-center gap-1 text-[9px] text-emerald-600 sm:text-[11px]">
              <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" /> Live ·{" "}
              {`0:${String(Math.floor(p * 42)).padStart(2, "0")}`}
            </p>
          </div>
          <div className="flex flex-1 flex-col justify-end gap-1.5 overflow-hidden">
            {shown.map((l, i) => (
              <p
                key={i}
                className={cn(
                  "tutorial-pop rounded-xl px-2.5 py-1.5 text-[10px] leading-snug sm:text-[12px]",
                  l.who === "agent" ? "self-start bg-[#f0f0ec] text-[#0a0a0a]" : "self-end bg-[#ede8ff] text-[#3b2a99]",
                )}
              >
                {l.text}
              </p>
            ))}
            {p > 0.85 && v.captured && (
              <div className="tutorial-pop flex flex-wrap gap-1">
                {v.captured.map((c) => (
                  <span key={c} className="rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[9px] text-emerald-700 sm:text-[10px]">
                    {c}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      );
    }
    case "switch": {
      const on = p > 0.45;
      const m = ease(seg(p, 0.1, 0.42));
      return (
        <div className="relative flex h-full flex-col gap-3">
          <div className="flex w-fit rounded-[10px] bg-[#ecece8] p-0.5">
            {["CRM", "Voice Agents"].map((l, i) => (
              <span
                key={l}
                className={cn(
                  "rounded-[8px] px-2.5 py-1 text-[11px] font-medium transition sm:text-[12.5px]",
                  (i === 1) === on ? "bg-white text-[#0a0a0a] shadow-sm" : "text-[#5c5c5c]",
                )}
              >
                {l}
              </span>
            ))}
          </div>
          <div className="flex flex-1 gap-3">
            <div className="flex w-[34%] flex-col gap-1 rounded-xl bg-[#f7f7f4] p-2">
              {(on ? v.voice : v.crm).map((item, i) => (
                <span
                  key={item + on}
                  className="tutorial-pop rounded-md px-2 py-1 text-[10px] text-[#0a0a0a] sm:text-[12px]"
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  {item}
                </span>
              ))}
            </div>
            <div className="flex-1 rounded-xl border border-dashed border-black/10" />
          </div>
          <Cursor x={50 - 30 * m} y={60 - 55 * m} click={p > 0.4 && p < 0.55} />
        </div>
      );
    }
  }
}
