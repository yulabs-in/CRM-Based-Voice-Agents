import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Check,
  ChevronRight,
  HelpCircle,
  RotateCcw,
  Scissors,
  Smile,
  Sparkles,
  Type,
  X,
} from "lucide-react";
import { prefersReducedMotion } from "@/components/ui/agent-motion";
import { cn } from "@/lib/utils";

/* ─────────────────────────────────────────────────────────
 * SELECTION ACTIONS BAR (Beautiful UI reference, MIT)
 * Persistent 36px pill beneath highlighted voice script text.
 * - WAAPI width morph across idle -> thinking -> streaming -> result
 * - rAF-batched translate3d anchor tracking last selected line + 8px
 * - 9ms / 2-char streaming rewrite with 6-character blurred leading edge
 * ───────────────────────────────────────────────────────── */

type Mode = "idle" | "thinking" | "streaming" | "result";

const ACTION_BUSY: Record<string, string> = {
  Improve: "Improving",
  Shorten: "Shortening",
  "Change tone": "Changing tone",
  "Fix grammar": "Fixing grammar",
};

/** Pure voice-agent text rewrite helper used by the Selection Actions Bar. */
export function rewriteVoiceLine(
  original: string,
  action: string,
  languageLabel?: string,
): string {
  const clean = original.trim() || "Hello, am I speaking with {customer_name}?";
  const lower = action.toLowerCase();

  if (lower.includes("shorten")) {
    return clean
      .replace(/^hello[,!]?\s*/i, "Hi, ")
      .replace(/\s+just calling to\s+/i, " calling to ")
      .replace(/would you have a quick moment\??/i, "got a moment?")
      .slice(0, 110);
  }
  if (lower.includes("tone")) {
    return `Hi {customer_name} — calling warmly from your workspace team to check in briefly. Do you have a minute right now?`;
  }
  if (lower.includes("grammar")) {
    const capped = clean.charAt(0).toUpperCase() + clean.slice(1);
    return /[.?!]$/.test(capped) ? capped : `${capped}.`;
  }
  if (lower.includes("improve") || lower.includes("punch")) {
    return languageLabel
      ? `Namaste {customer_name}, quick check-in in ${languageLabel} regarding your request — would now be a good time to talk?`
      : `Hello {customer_name}, quick follow-up regarding your recent inquiry — is now a convenient time for a brief call?`;
  }
  // Custom prompt instruction
  return `${clean.replace(/[.?!]+$/, "")} (${action.trim()}).`;
}

export function SelectionActionsBar({
  lead = "Opening greeting:",
  text,
  languageLabel,
  onKeep,
}: {
  lead?: string;
  text: string;
  languageLabel?: string;
  onKeep: (nextText: string) => void;
}) {
  const [shown, setShown] = useState(false);
  const [mode, setMode] = useState<Mode>("idle");
  const [action, setAction] = useState("Improve");
  const [prompt, setPrompt] = useState("");
  const [typingWidth, setTypingWidth] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [anchor, setAnchor] = useState({ x: 0, y: 0 });
  const [positioned, setPositioned] = useState(false);
  const [rewrite, setRewrite] = useState(text);
  const [streamLen, setStreamLen] = useState(0);
  const [explainTip, setExplainTip] = useState(false);

  const hostRef = useRef<HTMLDivElement>(null);
  const selectionRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number | null>(null);
  const prevModeRef = useRef<Mode>("idle");
  const lastWidthRef = useRef(0);
  const widthAnimRef = useRef<Animation | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setShown(true), 280);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (mode !== "thinking") return;
    const t = window.setTimeout(() => {
      setStreamLen(0);
      setMode("streaming");
    }, 700);
    return () => window.clearTimeout(t);
  }, [mode]);

  const place = useCallback(() => {
    if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
    frameRef.current = window.requestAnimationFrame(() => {
      frameRef.current = null;
      const host = hostRef.current;
      const sel = selectionRef.current;
      if (!host || !sel) return;

      const bounds = sel.getBoundingClientRect();
      const lines = Array.from(sel.getClientRects());
      const last = lines.at(-1);
      if (!last) return;

      const hostRect = host.getBoundingClientRect();
      const x = Math.round(bounds.left - hostRect.left + bounds.width / 2);
      const y = Math.round(last.bottom - hostRect.top + 8);
      setAnchor((cur) => (cur.x === x && cur.y === y ? cur : { x, y }));
      setPositioned(true);
    });
  }, []);

  useEffect(() => {
    if (mode !== "streaming") return;
    const id = window.setInterval(() => {
      setStreamLen((cur) => {
        const next = Math.min(cur + 2, rewrite.length);
        place();
        if (next >= rewrite.length) {
          window.clearInterval(id);
          setMode("result");
        }
        return next;
      });
    }, 9);
    return () => window.clearInterval(id);
  }, [mode, rewrite.length, place]);

  useLayoutEffect(() => {
    place();
  }, [mode, text, place]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const obs = typeof ResizeObserver !== "undefined" ? new ResizeObserver(place) : null;
    obs?.observe(host);
    window.addEventListener("resize", place);
    return () => {
      obs?.disconnect();
      window.removeEventListener("resize", place);
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
    };
  }, [place]);

  useLayoutEffect(() => {
    const bar = barRef.current;
    const content = contentRef.current;
    if (!bar || !content) return;

    const nextW = Math.ceil(content.getBoundingClientRect().width) + 8;
    const liveW =
      widthAnimRef.current?.playState === "running"
        ? Math.ceil(bar.getBoundingClientRect().width)
        : 0;
    const prevW = liveW || lastWidthRef.current || Math.ceil(bar.getBoundingClientRect().width);

    if (prevModeRef.current !== mode && Math.abs(nextW - prevW) > 1 && !prefersReducedMotion()) {
      widthAnimRef.current?.cancel();
      const anim = bar.animate([{ width: `${prevW}px` }, { width: `${nextW}px` }], {
        duration: 320,
        easing: "cubic-bezier(0.23,1,0.32,1)",
      });
      widthAnimRef.current = anim;
      anim.onfinish = () => {
        lastWidthRef.current = nextW;
        widthAnimRef.current = null;
      };
    } else {
      lastWidthRef.current = nextW;
    }
    prevModeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const obs =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            if (widthAnimRef.current?.playState === "running") return;
            lastWidthRef.current = Math.ceil(content.getBoundingClientRect().width) + 8;
          })
        : null;
    obs?.observe(content);
    return () => {
      obs?.disconnect();
      widthAnimRef.current?.cancel();
    };
  }, []);

  function runAction(nextAction: string) {
    setExplainTip(false);
    setAction(nextAction);
    setExpanded(false);
    setRewrite(rewriteVoiceLine(text, nextAction, languageLabel));
    setMode("thinking");
  }

  function resetToIdle() {
    setExpanded(false);
    setPrompt("");
    setTypingWidth(null);
    setAction("Improve");
    setMode("idle");
  }

  const busy = mode === "thinking" || mode === "streaming";
  const visible = shown && positioned;
  const hasPrompt = prompt.trim().length > 0;
  const busyLabel = ACTION_BUSY[action] ?? "Editing";

  const shownRewrite = rewrite.slice(0, streamLen);
  const split = mode === "streaming" ? Math.max(0, shownRewrite.length - 6) : shownRewrite.length;
  const sharpPart = shownRewrite.slice(0, split);
  const tailPart = shownRewrite.slice(split);

  return (
    <div className="w-full rounded-xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-white p-3.5 tracking-[-0.01em]">
      <div ref={hostRef} className="relative select-none pb-12">
        <p className="text-[13px] leading-relaxed text-[#5c5c5c]">
          <span className="mr-1.5 font-medium text-[#8a8a8a]">{lead}</span>
          <span
            ref={selectionRef}
            className="box-decoration-clone rounded-[3px] bg-[color-mix(in_srgb,#0a0a0a_8%,#f7f7f4)] px-1 py-0.5 text-[#0a0a0a]"
          >
            {mode === "idle" || mode === "thinking" ? (
              text
            ) : mode === "streaming" ? (
              <>
                {sharpPart}
                {tailPart && (
                  <span
                    style={
                      prefersReducedMotion()
                        ? undefined
                        : {
                            filter: "blur(1.6px)",
                            WebkitMaskImage:
                              "linear-gradient(to right, #000 20%, rgba(0,0,0,0.2))",
                            maskImage: "linear-gradient(to right, #000 20%, rgba(0,0,0,0.2))",
                          }
                    }
                  >
                    {tailPart}
                  </span>
                )}
                <span
                  aria-hidden="true"
                  className="ml-0.5 inline-block h-[1.05em] w-[2px] rounded-[1px] bg-[#0a0a0a] align-text-bottom"
                />
              </>
            ) : (
              rewrite
            )}
          </span>
        </p>

        {explainTip && (
          <p className="mt-2 rounded-lg bg-[#f7f7f4] px-2.5 py-1.5 text-[11.5px] text-[#5c5c5c]">
            Tip: Keep opening lines under 20 words and keep <code className="font-mono">{`{customer_name}`}</code> intact for personalized calls.
          </p>
        )}

        <div
          role="toolbar"
          aria-label="AI actions for the selected voice line"
          className="motion-reduce-instant absolute top-0 left-0 z-10"
          style={{
            transform: `translate3d(${anchor.x}px, ${anchor.y}px, 0) translateX(-50%)`,
            transition:
              "transform 320ms cubic-bezier(0.77,0,0.175,1), opacity 180ms ease-out",
            opacity: visible ? 1 : 0,
            pointerEvents: visible ? "auto" : "none",
            willChange: "transform",
          }}
        >
          <div
            ref={barRef}
            className="flex h-9 w-fit max-w-[calc(100vw-48px)] items-center justify-center gap-0.5 overflow-hidden rounded-full border border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-white p-1 text-[#0a0a0a] shadow-float"
            style={{
              width: mode === "idle" && hasPrompt && typingWidth ? typingWidth : undefined,
              ...(visible
                ? { animation: "pop-in 220ms cubic-bezier(0.23,1,0.32,1) both" }
                : {}),
            }}
          >
            <div
              ref={contentRef}
              className="flex w-fit shrink-0 items-center justify-center gap-0.5"
              style={{
                width:
                  mode === "idle" && hasPrompt && typingWidth ? typingWidth - 8 : undefined,
              }}
            >
              {busy && (
                <span className="inline-flex h-7 items-center gap-1.5 whitespace-nowrap px-2.5 text-[12.5px] text-[#5c5c5c]">
                  <span
                    aria-hidden="true"
                    className="motion-pause-spin size-3 shrink-0 rounded-full border-[1.5px] border-[color-mix(in_srgb,#0a0a0a_18%,#f7f7f4)] border-t-[#5c5c5c]"
                    style={{ animation: "spin-trace 700ms linear infinite" }}
                  />
                  {mode === "thinking" ? (
                    <span
                      className="bg-clip-text text-transparent"
                      style={{
                        backgroundImage:
                          "linear-gradient(90deg, #8a8a8a 35%, #0a0a0a 50%, #8a8a8a 65%)",
                        backgroundSize: "200% 100%",
                        animation: prefersReducedMotion()
                          ? "none"
                          : "shimmer-text 1.8s linear infinite",
                        color: prefersReducedMotion() ? "#5c5c5c" : undefined,
                      }}
                    >
                      {busyLabel}…
                    </span>
                  ) : (
                    <span>{busyLabel}…</span>
                  )}
                </span>
              )}

              {mode === "result" && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onKeep(rewrite);
                      resetToIdle();
                    }}
                    className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-[#0a0a0a] px-2.5 text-[12.5px] text-[#f7f7f4] transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.96]"
                  >
                    <Check className="size-3.5" />
                    Keep
                  </button>
                  <button
                    type="button"
                    onClick={resetToIdle}
                    className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-[12px] text-[#0a0a0a] transition-[background-color,transform] duration-150 hover:bg-[#f7f7f4] active:scale-[0.96]"
                  >
                    <X className="size-3.5" />
                    Discard
                  </button>
                  <span className="mx-0.5 h-4 w-px shrink-0 bg-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)]" />
                  <button
                    type="button"
                    aria-label="Try again"
                    onClick={() => runAction(action)}
                    className="flex size-7 shrink-0 items-center justify-center rounded-full text-[#8a8a8a] transition duration-150 hover:bg-[#ecece8] hover:text-[#5c5c5c] active:scale-[0.96]"
                  >
                    <RotateCcw className="size-3.5" />
                  </button>
                </>
              )}

              {mode === "idle" && (
                <>
                  <div
                    className="motion-reduce-instant flex min-w-0 items-center overflow-hidden transition-[max-width,opacity,transform]"
                    style={{
                      maxWidth: expanded
                        ? 0
                        : hasPrompt && typingWidth
                          ? typingWidth - 40
                          : 145,
                      opacity: expanded ? 0 : 1,
                      transform: expanded ? "translateX(-8px)" : "translateX(0)",
                      transitionDuration: "400ms",
                      transitionTimingFunction: "cubic-bezier(0.23,1,0.32,1)",
                    }}
                  >
                    <form
                      className="motion-reduce-instant flex h-7 shrink-0 items-center transition-[width]"
                      style={{
                        width: hasPrompt && typingWidth ? typingWidth - 40 : 145,
                        transitionDuration: "400ms",
                        transitionTimingFunction: "cubic-bezier(0.23,1,0.32,1)",
                      }}
                      onSubmit={(e) => {
                        e.preventDefault();
                        runAction(prompt.trim() || "Improve");
                      }}
                    >
                      <input
                        value={prompt}
                        onChange={(e) => {
                          const next = e.target.value;
                          if (!prompt.trim() && next.trim()) {
                            setTypingWidth(
                              Math.ceil(barRef.current?.getBoundingClientRect().width ?? 0),
                            );
                          } else if (!next.trim()) {
                            setTypingWidth(null);
                          }
                          setPrompt(next);
                        }}
                        aria-label="Describe edits"
                        placeholder="Describe edits"
                        className="h-7 w-full bg-transparent pl-3 pr-2 text-[12.5px] text-[#0a0a0a] outline-none placeholder:text-[#8a8a8a]"
                      />
                    </form>
                  </div>

                  <div
                    className="motion-reduce-instant flex min-w-0 items-center gap-0.5 overflow-hidden transition-[max-width,opacity,transform]"
                    style={{
                      maxWidth: hasPrompt ? 0 : expanded ? 462 : 224,
                      opacity: hasPrompt ? 0 : 1,
                      transform: hasPrompt ? "translateX(-8px)" : "translateX(0)",
                      transitionDuration: "400ms",
                      transitionTimingFunction: "cubic-bezier(0.23,1,0.32,1)",
                    }}
                  >
                    {!expanded && (
                      <span className="mx-1 h-4 w-px shrink-0 bg-[color-mix(in_srgb,#0a0a0a_14%,#f7f7f4)]" />
                    )}
                    <button
                      type="button"
                      onClick={() => setExplainTip((cur) => !cur)}
                      className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-[12px] text-[#0a0a0a] transition duration-150 hover:bg-[#f7f7f4] active:scale-[0.96]"
                    >
                      <HelpCircle className="size-3.5" />
                      Explain
                    </button>
                    <button
                      type="button"
                      onClick={() => runAction("Improve")}
                      className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-[12px] text-[#0a0a0a] transition duration-150 hover:bg-[#f7f7f4] active:scale-[0.96]"
                    >
                      <Sparkles className="size-3.5" />
                      Improve
                    </button>

                    <div
                      className="motion-reduce-instant flex min-w-0 items-center gap-0.5 overflow-hidden transition-[max-width,opacity,margin]"
                      style={{
                        maxWidth: expanded ? 262 : 0,
                        opacity: expanded ? 1 : 0,
                        marginLeft: expanded ? 2 : 0,
                        transitionDuration: "400ms",
                        transitionTimingFunction: "cubic-bezier(0.23,1,0.32,1)",
                      }}
                    >
                      {[
                        { label: "Shorten", act: "Shorten", icon: Scissors },
                        { label: "Tone", act: "Change tone", icon: Smile },
                        { label: "Grammar", act: "Fix grammar", icon: Type },
                      ].map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => runAction(item.act)}
                          className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-[12px] text-[#0a0a0a] transition duration-150 hover:bg-[#f7f7f4] active:scale-[0.96]"
                        >
                          <item.icon className="size-3.5" />
                          {item.label}
                        </button>
                      ))}
                    </div>

                    <span className="mx-0.5 h-4 w-px shrink-0 bg-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)]" />
                    <button
                      type="button"
                      aria-label={expanded ? "Show fewer actions" : "Show more actions"}
                      aria-expanded={expanded}
                      onClick={() => setExpanded((cur) => !cur)}
                      className="flex size-7 shrink-0 items-center justify-center rounded-full text-[#0a0a0a] transition duration-200 hover:bg-[#f7f7f4] active:scale-[0.96]"
                    >
                      <span
                        className="motion-reduce-instant flex transition-transform"
                        style={{
                          transitionDuration: "400ms",
                          transitionTimingFunction: "cubic-bezier(0.23,1,0.32,1)",
                          transform: expanded ? "rotate(180deg)" : "rotate(0deg)",
                        }}
                      >
                        <ChevronRight className="size-3.5" />
                      </span>
                    </button>
                  </div>

                  <div
                    className="motion-reduce-instant flex min-w-0 items-center overflow-hidden transition-[max-width,opacity,transform]"
                    style={{
                      maxWidth: hasPrompt ? 30 : 0,
                      opacity: hasPrompt ? 1 : 0,
                      transform: hasPrompt ? "scale(1)" : "scale(0.88)",
                      transitionDuration: "400ms",
                      transitionTimingFunction: "cubic-bezier(0.23,1,0.32,1)",
                    }}
                  >
                    <button
                      type="button"
                      aria-label="Send edit instruction"
                      onClick={() => runAction(prompt.trim())}
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-full bg-[#0a0a0a] text-white transition duration-200 active:scale-[0.94]",
                      )}
                    >
                      <ArrowUp className="size-4" strokeWidth={2.4} />
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      <span className="sr-only" role="status" aria-live="polite">
        {mode === "result" ? "Rewrite ready. Keep or discard it." : ""}
      </span>
    </div>
  );
}
