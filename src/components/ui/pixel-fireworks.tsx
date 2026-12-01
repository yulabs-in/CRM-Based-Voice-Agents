import { useEffect, useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { prefersReducedMotion } from "@/components/ui/agent-motion";

/* ─────────────────────────────────────────────────────────
 * PIXEL FIREWORKS ON DEAL WON (Joe Bell / Damn Good UI)
 * - 300ms delay -> primary dotted ring in green/blue/red (~1.2s)
 * - 2-3 smaller staggered bursts (0.35s apart, ~1s each)
 * - Corner "Deal won" toast (~300ms cubic-bezier(0.2, 0.8, 0.2, 1))
 * ───────────────────────────────────────────────────────── */

const EVENT_NAME = "yulabs:pixel-fireworks";
const COLORS = ["#16a34a", "#3b82f6", "#ef4444", "#22c55e", "#60a5fa"];

export function triggerPixelFireworks(label = "Deal won"): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: { label } }));
}

type BurstSpec = {
  cxRatio: number;
  cyRatio: number;
  maxRadiusRatio: number;
  delayMs: number;
  durationMs: number;
  dots: number;
};

const BURSTS: BurstSpec[] = [
  { cxRatio: 0.5, cyRatio: 0.36, maxRadiusRatio: 0.33, delayMs: 300, durationMs: 1200, dots: 36 },
  { cxRatio: 0.28, cyRatio: 0.28, maxRadiusRatio: 0.18, delayMs: 650, durationMs: 1000, dots: 24 },
  { cxRatio: 0.72, cyRatio: 0.32, maxRadiusRatio: 0.19, delayMs: 1000, durationMs: 1000, dots: 24 },
  { cxRatio: 0.52, cyRatio: 0.54, maxRadiusRatio: 0.16, delayMs: 1380, durationMs: 950, dots: 20 },
];

export function PixelFireworksHost() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [toastLabel, setToastLabel] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    function showToast(label: string) {
      setToastLabel(label);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setToastLabel(null), 3400);
    }

    function launchCanvas() {
      const canvas = canvasRef.current;
      if (!canvas || prefersReducedMotion()) return;
      const ctx = canvas.getContext?.("2d");
      if (!ctx) return;

      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const start = performance.now();
      const totalEnd = Math.max(...BURSTS.map((b) => b.delayMs + b.durationMs));

      const frame = (now: number) => {
        const elapsed = now - start;
        ctx.clearRect(0, 0, w, h);

        for (let bi = 0; bi < BURSTS.length; bi++) {
          const b = BURSTS[bi]!;
          const local = elapsed - b.delayMs;
          if (local < 0 || local > b.durationMs) continue;

          const p = local / b.durationMs;
          const easeOut = 1 - Math.pow(1 - p, 3);
          const radius = Math.min(w, h) * b.maxRadiusRatio * easeOut;
          const droop = p * p * 26;
          const alpha = Math.max(0, 1 - p);
          const cx = w * b.cxRatio;
          const cy = h * b.cyRatio;

          ctx.globalAlpha = alpha;
          for (let di = 0; di < b.dots; di++) {
            const angle = (Math.PI * 2 * di) / b.dots + bi * 0.25;
            const px = Math.round(cx + Math.cos(angle) * radius);
            const py = Math.round(cy + Math.sin(angle) * radius + droop);
            const sz = di % 2 === 0 ? 5 : 4;
            ctx.fillStyle = COLORS[(di + bi) % COLORS.length]!;
            ctx.fillRect(px, py, sz, sz);

            // Inner staggered pixel dot
            const innerR = radius * 0.62;
            const ix = Math.round(cx + Math.cos(angle + 0.14) * innerR);
            const iy = Math.round(cy + Math.sin(angle + 0.14) * innerR + droop * 0.7);
            ctx.fillRect(ix, iy, 3, 3);
          }
        }

        ctx.globalAlpha = 1;
        if (elapsed < totalEnd) {
          rafRef.current = window.requestAnimationFrame(frame);
        } else {
          ctx.clearRect(0, 0, w, h);
          rafRef.current = null;
        }
      };

      rafRef.current = window.requestAnimationFrame(frame);
    }

    const onCelebrate = (e: Event) => {
      const detail = (e as CustomEvent<{ label?: string }>).detail;
      showToast(detail?.label || "Deal won");
      launchCanvas();
    };

    window.addEventListener(EVENT_NAME, onCelebrate);
    return () => {
      window.removeEventListener(EVENT_NAME, onCelebrate);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 h-screen w-screen"
      />
      {toastLabel && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-white px-4 py-2.5 text-sm font-medium text-[#0a0a0a] shadow-float"
          style={{
            animation: prefersReducedMotion()
              ? "fade-in 200ms ease-out both"
              : "fade-up 300ms cubic-bezier(0.2, 0.8, 0.2, 1) both",
          }}
        >
          <span className="flex size-5 items-center justify-center rounded-full bg-[#16a34a] text-white">
            <CheckCircle2 className="size-3.5" />
          </span>
          <span>{toastLabel}</span>
        </div>
      )}
    </>
  );
}
