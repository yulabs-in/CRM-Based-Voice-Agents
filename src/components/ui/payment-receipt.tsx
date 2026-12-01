import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/components/ui/agent-motion";

/* ─────────────────────────────────────────────────────────
 * RECEIPT RISES WITH CONFETTI (reference: Brad / Damn Good UI)
 * 0ms    header de-blurs (8px -> 0, 400ms)
 * 300ms  perforated receipt card rises from bottom (675ms)
 * 500ms  check icon scales & SVG stroke draws (320ms / 260ms)
 * 530ms  84 physics confetti pieces burst from behind receipt edge
 * 700ms  subtitle fades up (250ms)
 * ───────────────────────────────────────────────────────── */

const CONFETTI_COLORS = [
  "#8b5cf6",
  "#ec4899",
  "#f59e0b",
  "#22c55e",
  "#3b82f6",
  "#f97316",
  "#14b8a6",
];

export type ReceiptField = { label: string; value: string; accent?: boolean };

export function PaymentReceiptCelebration({
  title = "Payment successful",
  subtitle,
  receiptNo,
  customer,
  dateLabel,
  itemLabel,
  amountLabel,
  fields,
}: {
  title?: string;
  subtitle: string;
  receiptNo: string;
  customer: string;
  dateLabel: string;
  itemLabel: string;
  amountLabel: string;
  fields: ReceiptField[];
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const checkRef = useRef<SVGSVGElement>(null);
  const checkPathRef = useRef<SVGPathElement>(null);
  const receiptRef = useRef<HTMLElement>(null);
  const backConfettiRef = useRef<HTMLDivElement>(null);
  const frontConfettiRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const titleEl = titleRef.current;
    const subEl = subRef.current;
    const checkEl = checkRef.current;
    const pathEl = checkPathRef.current;
    const receiptEl = receiptRef.current;
    const backEl = backConfettiRef.current;
    const frontEl = frontConfettiRef.current;

    if (!titleEl || !subEl || !checkEl || !pathEl || !receiptEl || !backEl || !frontEl) return;

    const anims: Animation[] = [];
    const go = (el: Element, kf: Keyframe[], opts: KeyframeAnimationOptions) => {
      if (typeof el.animate !== "function") return;
      const a = el.animate(kf, { fill: "both", ...opts });
      anims.push(a);
    };

    if (prefersReducedMotion()) {
      backEl.textContent = "";
      frontEl.textContent = "";
      go(titleEl, [{ opacity: 0 }, { opacity: 1 }], { duration: 250, delay: 0, easing: "ease" });
      go(checkEl, [{ opacity: 0 }, { opacity: 1 }], { duration: 250, delay: 500, easing: "ease" });
      go(receiptEl, [{ opacity: 0 }, { opacity: 1 }], { duration: 250, delay: 300, easing: "ease" });
      go(subEl, [{ opacity: 0 }, { opacity: 1 }], { duration: 250, delay: 700, easing: "ease" });
      go(pathEl, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 0, delay: 500 });
    } else {
      go(
        titleEl,
        [
          { opacity: 0, filter: "blur(8px)" },
          { opacity: 1, filter: "blur(0)" },
        ],
        { duration: 400, easing: "ease-out" },
      );

      const rise = Math.max(280, window.innerHeight - receiptEl.getBoundingClientRect().top + 20);
      go(
        receiptEl,
        [{ transform: `translateY(${rise}px)` }, { transform: "none" }],
        { duration: 675, delay: 300, easing: "cubic-bezier(0.5, 0.3, 0.1, 1)" },
      );
      go(
        receiptEl,
        [
          { opacity: 0, filter: "blur(6px)" },
          { opacity: 1, filter: "blur(0)" },
        ],
        { duration: 220, delay: 300, easing: "ease-out" },
      );

      go(
        checkEl,
        [
          { opacity: 0, transform: "scale(0.4)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 320, delay: 500, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
      );
      go(
        pathEl,
        [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
        { duration: 260, delay: 580, easing: "cubic-bezier(0.65, 0, 0.35, 1)" },
      );
      go(
        subEl,
        [
          { opacity: 0, transform: "translateY(4px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 250, delay: 700, easing: "ease-out" },
      );

      // Simulate 84 confetti pieces bursting from behind the receipt's top edge at t = 530ms
      backEl.textContent = "";
      frontEl.textContent = "";
      backEl.style.top = "8px";
      frontEl.style.top = "8px";

      const width = receiptEl.offsetWidth || 260;
      for (let i = 0; i < 84; i++) {
        const piece = document.createElement("i");
        const round = Math.random() < 0.3;
        const size = 5 + Math.random() * 5;
        piece.style.position = "absolute";
        piece.style.left = "0";
        piece.style.top = "0";
        piece.style.width = `${round ? size : size * 0.6}px`;
        piece.style.height = `${size}px`;
        piece.style.margin = `${-size / 2}px 0 0 ${-(round ? size : size * 0.6) / 2}px`;
        piece.style.borderRadius = round ? "50%" : "1px";
        piece.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
        piece.style.opacity = "0";
        piece.style.willChange = "transform, opacity";
        (i % 2 ? frontEl : backEl).append(piece);

        const angle = ((-90 + (Math.random() * 2 - 1) * 70) * Math.PI) / 180;
        const speed = 240 + Math.random() * 700;
        let x = (Math.random() - 0.5) * width * 0.8;
        let y = 0;
        let vx = Math.cos(angle) * speed;
        let vy = Math.sin(angle) * speed;
        let rot = Math.random() * 360;
        const vr = (Math.random() * 2 - 1) * 540;
        const life = 2600 * (0.85 + Math.random() * 0.3);
        const steps = 24;
        const dt = life / 1000 / steps;
        const flip = 4 + Math.random() * 6;
        const kf: Keyframe[] = [];

        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          kf.push({
            transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${rot.toFixed(0)}deg) scaleY(${Math.cos(t * flip).toFixed(2)})`,
            opacity: t < 0.04 ? t / 0.04 : t > 0.7 ? (1 - t) / 0.3 : 1,
          });
          for (let k = 0; k < 4; k++) {
            const h = dt / 4;
            vx *= 1 - 1.9 * h;
            vy = vy * (1 - 1.9 * h) + 760 * h;
            x += vx * h;
            y += vy * h;
            rot += vr * h;
          }
        }
        go(piece, kf, { duration: life, delay: 530, easing: "linear" });
      }
    }

    return () => {
      for (const a of anims) a.cancel();
    };
  }, [receiptNo]);

  return (
    <section className="relative grid justify-items-center gap-4 pt-2" aria-labelledby="pay-title">
      <div className="grid justify-items-center gap-1 text-center">
        <svg ref={checkRef} className="mb-1 size-7" viewBox="0 0 22 22" aria-hidden="true">
          <circle cx="11" cy="11" r="9.5" fill="none" stroke="#16a34a" strokeWidth="1.6" />
          <path
            ref={checkPathRef}
            pathLength={1}
            d="M7 11.3 9.8 14 15 8.4"
            fill="none"
            stroke="#16a34a"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={1}
            strokeDashoffset={1}
          />
        </svg>
        <h1 ref={titleRef} id="pay-title" className="font-display text-2xl font-medium text-[#0a0a0a]">
          {title}
        </h1>
        <p ref={subRef} className="text-sm text-[#5c5c5c]">
          {subtitle}
        </p>
      </div>

      <div className="relative w-full max-w-[300px]">
        <div
          ref={backConfettiRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 h-0 w-0"
        />

        <article
          ref={receiptRef}
          aria-label="Receipt"
          className="relative z-[1] rounded-[4px] bg-[#fbf6e2] px-5 pt-4 pb-4 text-[11px] leading-snug text-[#2b2a26] shadow-[0_1px_1px_rgba(60,50,20,0.08),0_18px_36px_-16px_rgba(60,50,20,0.35)]"
        >
          {/* Perforated top paper punch-outs matching page background #f7f7f4 */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-1 h-2"
            style={{
              background:
                "radial-gradient(circle 4px at 8px 4px, #f7f7f4 98%, transparent) 0 0 / 16px 8px repeat-x",
            }}
          />

          <p className="text-center text-[9px] uppercase tracking-[0.08em] text-[#8a8473]">
            Receipt · {receiptNo}
          </p>
          <h2 className="mt-1 text-center font-display text-base font-semibold tracking-[0.06em] text-[#2b2a26]">
            YULABS VOICE CRM
          </h2>
          <p className="text-center text-[9px] uppercase tracking-[0.08em] text-[#8a8473]">
            Payment confirmation
          </p>

          <dl className="my-3 grid grid-cols-2 gap-x-3 gap-y-2 border border-[#2b2a26] p-2.5">
            <div>
              <dt className="text-[8px] uppercase tracking-[0.06em] text-[#8a8473]">Workspace</dt>
              <dd className="truncate font-mono text-[10.5px]">{customer}</dd>
            </div>
            <div>
              <dt className="text-[8px] uppercase tracking-[0.06em] text-[#8a8473]">Date</dt>
              <dd className="font-mono text-[10.5px]">{dateLabel}</dd>
            </div>
            <div>
              <dt className="text-[8px] uppercase tracking-[0.06em] text-[#8a8473]">Plan / Item</dt>
              <dd className="truncate font-mono text-[10.5px]">{itemLabel}</dd>
            </div>
            <div>
              <dt className="text-[8px] uppercase tracking-[0.06em] text-[#8a8473]">Status</dt>
              <dd className="font-mono text-[10.5px] font-semibold">PAID</dd>
            </div>
            {fields.map((f) => (
              <div key={f.label}>
                <dt className="text-[8px] uppercase tracking-[0.06em] text-[#8a8473]">{f.label}</dt>
                <dd className={`font-mono text-[10.5px] ${f.accent ? "font-semibold text-[#15803d]" : ""}`}>
                  {f.value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="flex items-center justify-between pt-0.5">
            <span className="-rotate-12 rounded-[4px] border-2 border-[#d4433b] px-2 py-0.5 text-sm font-extrabold tracking-[0.08em] text-[#d4433b] opacity-85">
              PAID
            </span>
            <span className="border border-[#2b2a26] px-2.5 py-1 font-mono text-xs font-semibold">
              {amountLabel}
            </span>
          </div>

          <div className="mt-3 grid gap-1" aria-hidden="true">
            <i className="h-[3px] rounded-sm bg-[#e6dfc6]" />
            <i className="h-[3px] w-[85%] rounded-sm bg-[#e6dfc6]" />
            <i className="h-[3px] w-[60%] rounded-sm bg-[#e6dfc6]" />
          </div>
        </article>

        <div
          ref={frontConfettiRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 z-[2] h-0 w-0"
        />
      </div>
    </section>
  );
}
