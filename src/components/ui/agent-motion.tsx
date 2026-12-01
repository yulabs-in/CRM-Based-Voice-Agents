import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Check, ChevronDown, ChevronUp, Copy, CornerDownLeft, RotateCcw, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { cn } from "@/lib/utils";

/* ─────────────────────────────────────────────────────────
 * Shared Beautiful UI motion primitives adapted to Yulabs
 * Cursor palette (#f7f7f4 / #ecece8 / #0a0a0a / #5c5c5c).
 * MIT reference timings & curves preserved.
 * ───────────────────────────────────────────────────────── */

const THINKING_STAGES = [800, 600, 1800, 2600, 1600];
const STREAM_WORD_MS = 55;
const STREAM_HOLD_MS = 3400;
const APPROVAL_ADVANCE_MS = 480;
const APPROVAL_ROLL_MS = 400;
const APPROVAL_SLIDE = "360ms cubic-bezier(0.22, 1, 0.36, 1)";

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches)
  );
}

/* ── 1. THINKING TRACE ─────────────────────────────────── */

export type TraceRow = {
  primary: string;
  secondary?: string;
  mono?: boolean;
  add?: number;
  del?: number;
};

export function ThinkingTrace({
  variant = "Steps",
  rows,
  active = "Thinking",
  done = "Thought for 4 seconds",
  query,
  icon,
  onSettled,
}: {
  variant?: "Steps" | "Reasoning" | "Search" | "Coding";
  rows: TraceRow[];
  active?: string;
  done?: string;
  query?: string;
  icon?: ReactNode;
  onSettled?: () => void;
}) {
  const [stage, setStage] = useState(0);
  const [manualExpanded, setManualExpanded] = useState<boolean | null>(null);
  const [selectedTool, setSelectedTool] = useState<string | null>(null);
  const traceRef = useRef<HTMLDivElement>(null);
  const [lineHeight, setLineHeight] = useState(0);
  const settledRef = useRef(false);

  useEffect(() => {
    if (stage >= THINKING_STAGES.length - 1) return;
    const t = window.setTimeout(() => setStage((s) => s + 1), THINKING_STAGES[stage]);
    return () => window.clearTimeout(t);
  }, [stage]);

  const autoExpanded = stage >= 1 && stage < 4;
  const expanded = manualExpanded ?? autoExpanded;
  const working = stage < 3;
  const visible = stage < 2 ? 0 : stage === 2 ? Math.min(2, rows.length) : rows.length;

  useLayoutEffect(() => {
    if (traceRef.current) setLineHeight(traceRef.current.offsetHeight);
  }, [visible, expanded, variant, stage]);

  useEffect(() => {
    if (working || settledRef.current) return;
    settledRef.current = true;
    onSettled?.();
  }, [working, onSettled]);

  return (
    <div
      className="motion-reduce-instant flex w-full max-w-[380px] flex-col tracking-[-0.01em]"
      style={{
        minHeight: working || expanded ? 176 : undefined,
        transition: "min-height 400ms cubic-bezier(0.23,1,0.32,1)",
      }}
    >
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setManualExpanded((cur) => !(cur ?? autoExpanded))}
        className="-mx-1.5 flex w-fit items-center gap-2 rounded-lg px-1.5 py-1 transition-colors duration-100 hover:bg-[#ecece8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0a0a0a]"
      >
        {icon ? (
          <span
            className="flex shrink-0 transition-colors duration-200"
            style={{ color: working ? "#5c5c5c" : "#8a8a8a" }}
          >
            {icon}
          </span>
        ) : (
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill={working ? "#5c5c5c" : "#8a8a8a"}
            aria-hidden="true"
          >
            <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" />
          </svg>
        )}

        <span role="status" aria-live="polite" className="contents">
          {working ? (
            <span
              className="bg-clip-text text-[13px] font-medium whitespace-nowrap text-transparent"
              style={{
                backgroundImage:
                  "linear-gradient(90deg, #8a8a8a 35%, #0a0a0a 50%, #8a8a8a 65%)",
                backgroundSize: "200% 100%",
                animation: prefersReducedMotion() ? "none" : "shimmer-text 1.4s linear infinite",
                color: prefersReducedMotion() ? "#5c5c5c" : undefined,
              }}
            >
              {active}
            </span>
          ) : (
            <span
              className="text-[13px] font-medium whitespace-nowrap text-[#5c5c5c]"
              style={{ animation: "fade-in 350ms ease-out both" }}
            >
              {done}
            </span>
          )}
        </span>

        <ChevronDown
          className="motion-reduce-instant size-3.5 text-[#8a8a8a] transition-transform duration-300"
          style={{
            transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
            transform: expanded ? "rotate(180deg)" : "rotate(0deg)",
          }}
        />
      </button>

      <div
        className="motion-reduce-instant grid transition-[grid-template-rows,opacity]"
        style={{
          gridTemplateRows: expanded ? "1fr" : "0fr",
          opacity: expanded ? 1 : 0,
          transitionDuration: "400ms",
          transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)",
        }}
      >
        <div className="overflow-hidden">
          <div className="relative mt-1 ml-[5px] pl-4">
            <span
              aria-hidden="true"
              className="motion-reduce-instant absolute left-[3px] w-px bg-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)]"
              style={{
                top: -8,
                height: lineHeight ? Math.max(0, lineHeight - 2) : 0,
                transition: "height 500ms cubic-bezier(0.23,1,0.32,1)",
              }}
            />
            <div ref={traceRef} className="flex flex-col gap-1 py-1">
              {query && (
                <div
                  className="motion-fade-only flex h-6 items-center gap-2 px-1.5 text-[12.5px] text-[#5c5c5c]"
                  style={{
                    animation: expanded ? "fade-up 300ms cubic-bezier(0.23,1,0.32,1) both" : undefined,
                  }}
                >
                  <span>{query}</span>
                </div>
              )}

              {rows.slice(0, visible).map((row, i) => {
                const isLastWorking = variant === "Steps" && working && i === visible - 1;
                const inner = (
                  <>
                    {variant === "Steps" &&
                      (isLastWorking ? (
                        <span
                          aria-hidden="true"
                          className="motion-pause-spin size-3 shrink-0 rounded-full border-[1.5px] border-[color-mix(in_srgb,#0a0a0a_18%,#f7f7f4)] border-t-[#5c5c5c]"
                          style={{ animation: "spin-trace 700ms linear infinite" }}
                        />
                      ) : (
                        <Check className="size-3.5 shrink-0 text-[#8a8a8a]" strokeWidth={2.5} aria-hidden="true" />
                      ))}

                    <span
                      className={cn(
                        "min-w-0 truncate text-[12.5px]",
                        variant === "Reasoning"
                          ? "whitespace-normal leading-relaxed text-[#5c5c5c]"
                          : "font-medium text-[#0a0a0a]",
                      )}
                    >
                      {row.primary}
                    </span>

                    {row.secondary && (
                      <span className={cn("shrink-0 text-[11.5px] text-[#8a8a8a]", row.mono && "font-mono")}>
                        {row.secondary}
                      </span>
                    )}

                    {row.add !== undefined && (
                      <span className="shrink-0 font-mono text-[11px] tabular-nums">
                        <span className="text-[#16a34a]">+{row.add}</span>{" "}
                        <span className="text-[#dc2626]">−{row.del ?? 0}</span>
                      </span>
                    )}
                  </>
                );

                const rowAnim: CSSProperties = {
                  animation: `fade-up 320ms cubic-bezier(0.23,1,0.32,1) ${i * 120}ms both`,
                };

                if (variant === "Coding") {
                  const selected = selectedTool === row.primary;
                  return (
                    <button
                      key={row.primary}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setSelectedTool(selected ? null : row.primary)}
                      className={cn(
                        "motion-fade-only flex min-h-7 w-full items-center gap-2 rounded-[6px] px-1.5 py-0.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#0a0a0a]",
                        selected ? "bg-[#ecece8]" : "hover:bg-[#f7f7f4]",
                      )}
                      style={rowAnim}
                    >
                      {inner}
                    </button>
                  );
                }

                return (
                  <div
                    key={row.primary}
                    className="motion-fade-only flex min-h-7 w-full items-center gap-2 rounded-[6px] px-1.5 py-0.5 text-left"
                    style={rowAnim}
                  >
                    {inner}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── 2. STREAMING ANSWER ───────────────────────────────── */

export type StreamingToken = { text: string; cite?: boolean; chipLabel?: string };
export type StreamingSource = { name: string; meta: string; badgeColor?: string };

export function StreamingAnswer({
  tokens,
  sources = [],
  followUps = [],
  sourcesLabel,
  followUpsLabel = "Suggested next steps",
  loop = false,
  showActions = true,
  onFollowUp,
  onDone,
}: {
  tokens: StreamingToken[];
  sources?: StreamingSource[];
  followUps?: string[];
  sourcesLabel?: string;
  followUpsLabel?: string;
  loop?: boolean;
  showActions?: boolean;
  onFollowUp?: (text: string, index: number) => void;
  onDone?: () => void;
}) {
  const [count, setCount] = useState(0);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);
  const doneCalledRef = useRef(false);

  const done = count >= tokens.length;

  useEffect(() => {
    if (done && !loop) {
      if (!doneCalledRef.current) {
        doneCalledRef.current = true;
        onDone?.();
      }
      return;
    }
    const t = window.setTimeout(
      () => setCount((c) => (c >= tokens.length ? 0 : c + 1)),
      done ? STREAM_HOLD_MS : STREAM_WORD_MS,
    );
    return () => window.clearTimeout(t);
  }, [count, done, loop, tokens.length, onDone]);

  const plainText = tokens
    .filter((t) => !t.cite)
    .map((t) => t.text)
    .join(" ");

  function copyAnswer() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(plainText);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }

  return (
    <div className="w-full tracking-[-0.01em]">
      <p className="text-[14px] leading-relaxed text-[#0a0a0a]" aria-live="polite" aria-busy={!done}>
        {tokens.slice(0, count).map((token, i) =>
          token.cite ? (
            <span
              key={i}
              className="motion-fade-only mx-1 inline-flex h-[18px] translate-y-[-1px] items-center gap-1 rounded-[5px] border border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-[#ecece8] px-1.5 align-middle font-mono text-[10.5px] text-[#26251e]"
              style={{ animation: "pop-in 250ms cubic-bezier(0.23,1,0.32,1) both" }}
            >
              <span className="size-1.5 rounded-full bg-[#c0542c]" aria-hidden="true" />
              <span>{token.chipLabel ?? sources[0]?.meta ?? "voice-spec"}</span>
            </span>
          ) : (
            <span key={i} className="inline">
              {token.text}{" "}
            </span>
          ),
        )}
        {!done && (
          <span
            aria-hidden="true"
            className="ml-0.5 inline-block h-3 w-[2px] translate-y-0.5 rounded-full bg-[#0a0a0a]"
            style={{ animation: "fade-in 150ms ease-out both" }}
          />
        )}
      </p>

      {/* Action bar held back until stream finishes */}
      {showActions && (
      <div
        className="mt-2 flex flex-wrap items-center gap-0.5 transition-opacity"
        style={{
          transitionDuration: "400ms",
          transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
          opacity: done ? 1 : 0,
          pointerEvents: done ? "auto" : "none",
        }}
      >
        <button
          type="button"
          aria-label="Copy response"
          onClick={copyAnswer}
          className="flex size-6 items-center justify-center rounded-[6px] text-[#8a8a8a] transition-colors duration-100 hover:bg-[#ecece8] hover:text-[#26251e]"
        >
          {copied ? <Check className="size-3.5 text-[#0a0a0a]" /> : <Copy className="size-3.5" />}
        </button>
        <button
          type="button"
          aria-label="Replay stream"
          onClick={() => {
            doneCalledRef.current = false;
            setCount(0);
          }}
          className="flex size-6 items-center justify-center rounded-[6px] text-[#8a8a8a] transition-colors duration-100 hover:bg-[#ecece8] hover:text-[#26251e]"
        >
          <RotateCcw className="size-3.5" />
        </button>
        <button
          type="button"
          aria-label="Good response"
          aria-pressed={feedback === "up"}
          onClick={() => setFeedback((cur) => (cur === "up" ? null : "up"))}
          className={cn(
            "flex size-6 items-center justify-center rounded-[6px] transition-colors duration-100 hover:bg-[#ecece8]",
            feedback === "up" ? "text-[#0a0a0a]" : "text-[#8a8a8a] hover:text-[#26251e]",
          )}
        >
          <ThumbsUp className="size-3.5" />
        </button>
        <button
          type="button"
          aria-label="Bad response"
          aria-pressed={feedback === "down"}
          onClick={() => setFeedback((cur) => (cur === "down" ? null : "down"))}
          className={cn(
            "flex size-6 items-center justify-center rounded-[6px] transition-colors duration-100 hover:bg-[#ecece8]",
            feedback === "down" ? "text-[#0a0a0a]" : "text-[#8a8a8a] hover:text-[#26251e]",
          )}
        >
          <ThumbsDown className="size-3.5" />
        </button>

        {sources.length > 0 && (
          <button
            type="button"
            aria-expanded={sourcesOpen}
            onClick={() => setSourcesOpen((cur) => !cur)}
            className="ml-1.5 flex items-center gap-1.5 rounded-[6px] px-1.5 py-0.5 text-left transition-colors duration-150 hover:bg-[#ecece8]"
          >
            <span className="flex -space-x-1" aria-hidden="true">
              {sources.map((src) => (
                <span
                  key={src.name}
                  className={cn(
                    "size-3.5 rounded-full ring-[1.5px] ring-[#f7f7f4]",
                    src.badgeColor ?? "bg-[#0a0a0a]",
                  )}
                />
              ))}
            </span>
            <span className="text-[12px] text-[#5c5c5c]">
              {sourcesLabel ?? `${sources.length} detected`}
            </span>
          </button>
        )}
      </div>
      )}

      {sources.length > 0 && (
        <div
          className="motion-reduce-instant grid transition-[grid-template-rows,opacity] duration-300"
          style={{
            gridTemplateRows: done && sourcesOpen ? "1fr" : "0fr",
            opacity: done && sourcesOpen ? 1 : 0,
            transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)",
          }}
        >
          <div className="overflow-hidden">
            <div className="mt-1.5 flex flex-col rounded-[10px] border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#f7f7f4] p-1">
              {sources.map((src) => (
                <div
                  key={src.name}
                  className="flex items-center gap-2 rounded-[6px] px-2 py-1 text-[12px] text-[#5c5c5c]"
                >
                  <span
                    className={cn("size-2.5 shrink-0 rounded-full", src.badgeColor ?? "bg-[#0a0a0a]")}
                    aria-hidden="true"
                  />
                  <span className="animated-underline font-medium text-[#0a0a0a]">{src.name}</span>
                  <span className="ml-auto font-mono text-[10.5px] text-[#8a8a8a]">{src.meta}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {followUps.length > 0 && (
        <div
          className="mt-3 transition-opacity"
          style={{
            transitionDuration: "400ms",
            transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
            opacity: done ? 1 : 0,
            pointerEvents: done ? "auto" : "none",
          }}
        >
          <p className="text-[11.5px] font-medium text-[#5c5c5c]">{followUpsLabel}</p>
          <div className="mt-1 flex flex-col">
            {followUps.map((text, i) => (
              <button
                key={text}
                type="button"
                onClick={() => onFollowUp?.(text, i)}
                className="motion-fade-only -mx-1.5 flex items-center gap-2 rounded-[7px] border-b border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] px-1.5 py-1.5 text-left text-[12.5px] text-[#0a0a0a] transition-colors duration-100 hover:bg-[#ecece8]"
                style={
                  done
                    ? { animation: `fade-up 350ms cubic-bezier(0.23,1,0.32,1) ${i * 90}ms both` }
                    : { opacity: 0 }
                }
              >
                <CornerDownLeft className="size-3 shrink-0 text-[#8a8a8a]" aria-hidden="true" />
                <span>{text}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── 3. AGENT APPROVAL CARD ────────────────────────────── */

export type ApprovalQuestion = {
  q: string;
  type: "radio" | "check";
  options: string[];
};

export type ApprovalLabels = {
  skip: string;
  continue: string;
  send: string;
  customPlaceholder: string;
  sentMessage: string;
  reopenLabel: string;
};

const DEFAULT_APPROVAL_LABELS: ApprovalLabels = {
  skip: "Skip",
  continue: "Continue",
  send: "Approve & create",
  customPlaceholder: "Something else…",
  sentMessage: "Approved",
  reopenLabel: "Open approval",
};

function RollingDigits({ value }: { value: string }) {
  const prevRef = useRef(value);
  const [oldVal, setOldVal] = useState(value);
  const [newVal, setNewVal] = useState(value);
  const [rolling, setRolling] = useState(false);
  const [shifted, setShifted] = useState(false);
  const [dir, setDir] = useState<"up" | "down">("up");

  useEffect(() => {
    if (prevRef.current === value) return;
    const from = prevRef.current;
    prevRef.current = value;
    if (prefersReducedMotion()) {
      setOldVal(value);
      setNewVal(value);
      setRolling(false);
      return;
    }
    const fromN = parseInt(from, 10);
    const toN = parseInt(value, 10);
    setDir(Number.isFinite(fromN) && Number.isFinite(toN) && toN < fromN ? "down" : "up");
    setOldVal(from);
    setNewVal(value);
    setRolling(true);
    setShifted(false);

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => setShifted(true));
    });
    const done = window.setTimeout(() => {
      setRolling(false);
      setOldVal(value);
      setShifted(false);
    }, APPROVAL_ROLL_MS);

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(done);
    };
  }, [value]);

  const chars = rolling ? newVal : oldVal;

  return (
    <>
      {Array.from({ length: chars.length }, (_, i) => {
        const o = oldVal[i] ?? "";
        const n = chars[i] ?? "";
        if (!rolling || o === n) {
          return <span key={`${i}-${n}`}>{n}</span>;
        }
        const top = dir === "down" ? n : o;
        const bottom = dir === "down" ? o : n;
        const restY = dir === "down" ? "0" : "-1em";
        const startY = dir === "down" ? "-1em" : "0";
        return (
          <span
            key={`${i}-${o}-${n}-${dir}`}
            className="relative inline-block h-[1em] overflow-hidden align-[-0.05em] leading-[1em]"
          >
            <span
              className="flex flex-col transition-transform"
              style={{
                transitionDuration: "350ms",
                transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
                transform: `translateY(${shifted ? restY : startY})`,
              }}
            >
              <span className="h-[1em] leading-[1em]">{top}</span>
              <span className="h-[1em] leading-[1em]">{bottom}</span>
            </span>
          </span>
        );
      })}
    </>
  );
}

export function AgentApprovalCard({
  questions,
  labels,
  busy,
  className,
  onSubmitted,
  resettable = true,
}: {
  questions: ApprovalQuestion[];
  labels?: Partial<ApprovalLabels>;
  busy?: boolean;
  className?: string;
  onSubmitted?: (answers: Record<number, number[]>, custom: Record<number, string>) => void;
  resettable?: boolean;
}) {
  const t = { ...DEFAULT_APPROVAL_LABELS, ...labels };
  const [qi, setQi] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number[]>>({});
  const [custom, setCustom] = useState<Record<number, string>>({});
  const [sent, setSent] = useState(false);
  const [open, setOpen] = useState(true);

  const advanceTimer = useRef<number | null>(null);
  const questionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const menuRefs = useRef<(HTMLDivElement | null)[]>([]);
  const measured = useRef(false);
  const [viewportH, setViewportH] = useState<number | undefined>(undefined);
  const [trackY, setTrackY] = useState(0);
  const [animate, setAnimate] = useState(false);
  const [ready, setReady] = useState(false);
  const [glidePos, setGlidePos] = useState<{ qIdx: number; top: number; height: number; on: boolean }>({
    qIdx: 0,
    top: 0,
    height: 0,
    on: false,
  });

  const last = qi === questions.length - 1;
  const selected = answers[qi] ?? [];
  const hasAnswer = selected.length > 0 || Boolean(custom[qi]?.trim());

  const sync = (withAnim: boolean) => {
    const item = questionRefs.current[qi];
    if (!item) return;
    setViewportH(item.offsetHeight);
    setTrackY(item.offsetTop);
    setAnimate(withAnim && !prefersReducedMotion());
  };

  useLayoutEffect(() => {
    const withAnim = measured.current;
    measured.current = true;
    sync(withAnim);
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qi, answers, custom, open, sent]);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => sync(measured.current));
    return () => window.cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qi]);

  useEffect(() => () => {
    if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
  }, []);

  const goTo = (next: number) => {
    if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
    setGlidePos((prev) => ({ ...prev, on: false }));
    setQi(Math.min(Math.max(next, 0), questions.length - 1));
  };

  const send = () => {
    if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
    setSent(true);
    onSubmitted?.(answers, custom);
  };

  const advance = () => {
    if (last) send();
    else goTo(qi + 1);
  };

  const toggle = (index: number) => {
    const type = questions[qi].type;
    setAnswers((cur) => {
      const picked = cur[qi] ?? [];
      const next =
        type === "radio"
          ? [index]
          : picked.includes(index)
            ? picked.filter((item) => item !== index)
            : [...picked, index];
      return { ...cur, [qi]: next };
    });
    if (type === "radio") {
      setCustom((cur) => ({ ...cur, [qi]: "" }));
      if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
      advanceTimer.current = window.setTimeout(() => {
        if (last) send();
        else setQi((cur) => Math.min(questions.length - 1, cur + 1));
      }, APPROVAL_ADVANCE_MS);
    }
  };

  function updateGlide(qIdx: number, target: EventTarget | null) {
    const menu = menuRefs.current[qIdx];
    const row = (target as HTMLElement | null)?.closest?.("[data-menu-row]") as HTMLElement | null;
    if (!menu || !row || !menu.contains(row)) return;
    const mRect = menu.getBoundingClientRect();
    const rRect = row.getBoundingClientRect();
    setGlidePos({
      qIdx,
      top: rRect.top - mRect.top,
      height: rRect.height,
      on: true,
    });
  }

  const reset = () => {
    setQi(0);
    setAnswers({});
    setCustom({});
    setSent(false);
    setOpen(true);
    measured.current = false;
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-lg border border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-white px-3 py-2 text-[12.5px] font-medium text-[#0a0a0a] shadow-soft transition-colors duration-150 hover:bg-[#ecece8]"
      >
        {t.reopenLabel}
      </button>
    );
  }

  if (sent) {
    return (
      <div
        className="motion-fade-only flex w-full max-w-sm items-center gap-3"
        style={{ animation: "pop-in 260ms cubic-bezier(0.23,1,0.32,1) both" }}
      >
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ecfdf5] py-1 pr-3 pl-1 text-[12.5px] font-medium text-[#15803d]">
          <span className="flex size-[18px] items-center justify-center rounded-full bg-[#16a34a] text-white">
            <Check className="size-3" strokeWidth={3} />
          </span>
          {busy ? "Creating voice agent…" : t.sentMessage}
        </span>
        {resettable && !busy && (
          <button
            type="button"
            onClick={reset}
            className="text-[12px] font-medium text-[#8a8a8a] transition-colors duration-150 hover:text-[#0a0a0a]"
          >
            Edit answers
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={cn("w-full max-w-sm tracking-[-0.01em]", className)}>
      <div
        className="motion-fade-only relative overflow-hidden rounded-[12px] border border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-white shadow-soft"
        style={{ animation: "fade-up 380ms cubic-bezier(0.23,1,0.32,1) both" }}
      >
        <button
          type="button"
          aria-label="Dismiss approval"
          onClick={() => setOpen(false)}
          className="absolute right-2.5 top-2.5 z-10 inline-flex size-7 items-center justify-center rounded-lg text-[#8a8a8a] transition-colors duration-100 hover:bg-[#ecece8] hover:text-[#0a0a0a]"
        >
          <X className="size-3.5" />
        </button>

        <div className="p-3.5">
          <div
            className="motion-reduce-instant overflow-hidden"
            style={{ height: viewportH, transition: animate ? `height ${APPROVAL_SLIDE}` : undefined }}
            aria-live="polite"
          >
            <div
              className="motion-reduce-instant flex flex-col gap-[26px] will-change-transform"
              style={{
                transform: `translate3d(0, ${-trackY}px, 0)`,
                transition: animate ? `transform ${APPROVAL_SLIDE}` : undefined,
              }}
            >
              {questions.map((question, qIdx) => {
                const active = qIdx === qi;
                if (!ready && !active) return null;
                const picked = answers[qIdx] ?? [];

                return (
                  <div
                    key={qIdx}
                    ref={(el) => {
                      questionRefs.current[qIdx] = el;
                    }}
                    aria-hidden={active ? undefined : true}
                    style={{
                      opacity: active ? 1 : 0,
                      transition: animate ? `opacity ${APPROVAL_SLIDE}` : undefined,
                      pointerEvents: active ? undefined : "none",
                    }}
                  >
                    <div className="pr-7 text-[14px] font-medium text-[#0a0a0a]">{question.q}</div>
                    <div
                      ref={(el) => {
                        menuRefs.current[qIdx] = el;
                      }}
                      onMouseOver={(e) => updateGlide(qIdx, e.target)}
                      onMouseLeave={() => setGlidePos((p) => ({ ...p, on: false }))}
                      onFocus={(e) => updateGlide(qIdx, e.target)}
                      onBlur={(e) => {
                        if (!menuRefs.current[qIdx]?.contains(e.relatedTarget as Node)) {
                          setGlidePos((p) => ({ ...p, on: false }));
                        }
                      }}
                      className="relative mt-2.5 flex flex-col gap-1"
                    >
                      <span
                        aria-hidden="true"
                        className="motion-reduce-instant pointer-events-none absolute inset-x-0 rounded-lg bg-[#ecece8]"
                        style={{
                          top: glidePos.qIdx === qIdx ? glidePos.top : 0,
                          height: glidePos.qIdx === qIdx ? glidePos.height : 0,
                          opacity: glidePos.qIdx === qIdx && glidePos.on ? 1 : 0,
                          transition:
                            "top 220ms cubic-bezier(0.23,1,0.32,1), height 220ms cubic-bezier(0.23,1,0.32,1), opacity 150ms ease",
                        }}
                      />

                      {question.options.map((option, i) => {
                        const on = picked.includes(i);
                        return (
                          <button
                            key={option}
                            type="button"
                            data-menu-row
                            aria-pressed={on}
                            tabIndex={active ? 0 : -1}
                            onClick={() => {
                              if (active) toggle(i);
                            }}
                            className="relative z-10 flex items-center gap-2 rounded-lg py-1.5 pl-1 pr-2 text-left transition-colors duration-100"
                          >
                            <span
                              className={cn(
                                "flex size-4 shrink-0 items-center justify-center transition-colors duration-200",
                                question.type === "radio" ? "rounded-full" : "rounded-[5px]",
                                on
                                  ? "bg-[#0a0a0a] text-[#f7f7f4]"
                                  : "text-transparent shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,#0a0a0a_20%,#f7f7f4)]",
                              )}
                            >
                              {question.type === "radio" ? (
                                <span
                                  className="motion-reduce-instant size-1.5 rounded-full bg-[#f7f7f4] transition-transform duration-200"
                                  style={{ transform: on ? "scale(1)" : "scale(0)" }}
                                />
                              ) : (
                                <Check className="size-3" strokeWidth={3} />
                              )}
                            </span>
                            <span
                              className={cn(
                                "text-[13px] leading-snug transition-colors duration-200",
                                on ? "text-[#0a0a0a] font-medium" : "text-[#5c5c5c]",
                              )}
                            >
                              {option}
                            </span>
                          </button>
                        );
                      })}

                      <label
                        data-menu-row
                        className="relative z-10 flex items-center gap-2 rounded-lg py-1.5 pl-1 pr-2"
                      >
                        <input
                          value={custom[qIdx] ?? ""}
                          tabIndex={active ? 0 : -1}
                          onChange={(e) => {
                            if (!active) return;
                            setCustom((cur) => ({ ...cur, [qIdx]: e.target.value }));
                            if (question.type === "radio") {
                              setAnswers((cur) => ({ ...cur, [qIdx]: [] }));
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && hasAnswer) {
                              e.preventDefault();
                              advance();
                            }
                          }}
                          placeholder={t.customPlaceholder}
                          aria-label="Custom approval answer"
                          className="min-w-0 flex-1 bg-transparent pl-1 text-[13px] text-[#0a0a0a] outline-none placeholder:text-[#8a8a8a]"
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[color-mix(in_srgb,#0a0a0a_8%,#f7f7f4)] px-3.5 py-2.5">
          <div className="flex items-center gap-1 text-[#8a8a8a]">
            <button
              type="button"
              aria-label="Previous question"
              disabled={qi <= 0}
              onClick={() => goTo(qi - 1)}
              className="flex size-[18px] items-center justify-center rounded-[5px] transition-colors duration-100 enabled:hover:text-[#0a0a0a] disabled:opacity-30"
            >
              <ChevronUp className="size-3.5" />
            </button>
            <span className="inline-flex items-center font-mono text-[11.5px] font-medium tabular-nums text-[#8a8a8a]">
              <RollingDigits value={`${qi + 1} / ${questions.length}`} />
            </span>
            <button
              type="button"
              aria-label="Next question"
              disabled={last}
              onClick={() => goTo(qi + 1)}
              className="flex size-[18px] items-center justify-center rounded-[5px] transition-colors duration-100 enabled:hover:text-[#0a0a0a] disabled:opacity-30"
            >
              <ChevronDown className="size-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => (last ? setOpen(false) : goTo(qi + 1))}
              className="inline-flex h-7 items-center justify-center rounded-full bg-[#ecece8] px-3 text-[12.5px] font-medium text-[#0a0a0a] transition duration-150 hover:bg-[#e2e2dc] active:scale-[0.96]"
            >
              {t.skip}
            </button>
            <button
              type="button"
              disabled={!hasAnswer || busy}
              onClick={advance}
              className="inline-flex h-7 items-center justify-center rounded-full bg-[#0a0a0a] px-3 text-[12.5px] font-medium text-white transition duration-150 hover:bg-[#26251e] active:scale-[0.96] disabled:pointer-events-none disabled:opacity-50"
            >
              {last ? t.send : t.continue}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
