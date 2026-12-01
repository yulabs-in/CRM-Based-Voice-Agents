import { useEffect, useRef, useState } from "react";

/**
 * Maps a container's viewport rect to a [0, 1] lid-open progress:
 * 0 = closed as it enters/leaves the viewport, 1 = upright open while centered.
 */
export function computeLaptopOpenProgress(
  rectTop: number,
  rectHeight: number,
  viewportHeight: number,
): number {
  if (viewportHeight <= 0 || rectHeight <= 0) return 1;

  const enterStart = viewportHeight * 0.96;
  const openAt = viewportHeight * 0.42;
  const closeStart = -rectHeight * 0.28;
  const exitEnd = -rectHeight * 0.92;

  if (rectTop >= openAt) {
    const t = (enterStart - rectTop) / Math.max(1, enterStart - openAt);
    return Math.max(0, Math.min(1, t));
  }
  if (rectTop <= closeStart) {
    const t = (rectTop - exitEnd) / Math.max(1, closeStart - exitEnd);
    return Math.max(0, Math.min(1, t));
  }
  return 1;
}

export function LaptopDemoPlayer({
  src,
  ariaLabel,
}: {
  src: string;
  ariaLabel: string;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [openProgress, setOpenProgress] = useState(1);

  useEffect(() => {
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reducedMotion) {
      setOpenProgress(1);
      return;
    }

    let frame = 0;
    const sync = () => {
      frame = 0;
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setOpenProgress(computeLaptopOpenProgress(rect.top, rect.height, window.innerHeight));
    };

    const scheduleSync = () => {
      if (!frame) frame = window.requestAnimationFrame(sync);
    };

    sync();
    window.addEventListener("scroll", scheduleSync, { passive: true });
    window.addEventListener("resize", scheduleSync, { passive: true });

    return () => {
      window.removeEventListener("scroll", scheduleSync);
      window.removeEventListener("resize", scheduleSync);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (openProgress >= 0.72) {
      if (video.paused) {
        void video.play().catch(() => {});
      }
    } else if (openProgress < 0.35 && !video.paused) {
      video.pause();
    }
  }, [openProgress]);

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  }

  const lidAngleDeg = (1 - openProgress) * -68;
  const lidScale = 0.96 + openProgress * 0.04;
  const deckOpacity = 0.75 + openProgress * 0.25;

  return (
    <div ref={stageRef} className="w-full py-2" style={{ perspective: "1800px" }}>
      {/* Hinged MacBook display lid seated symmetrically inside base width */}
      <div
        className="relative mx-auto w-[96%] rounded-t-[20px] bg-gradient-to-b from-[#e4e4df] via-[#cdcdc6] to-[#adada6] p-[2px] pb-0 shadow-[0_32px_64px_-22px_rgba(10,10,10,0.32)] will-change-transform"
        style={{
          transform: `rotateX(${lidAngleDeg.toFixed(2)}deg) scale(${lidScale.toFixed(3)})`,
          transformOrigin: "bottom center",
          transformStyle: "preserve-3d",
          transition: "transform 80ms linear",
        }}
      >
        <div className="relative rounded-t-[18px] bg-[#0a0a0a] px-[7px] pt-[6px] pb-[10px] sm:px-[10px] sm:pt-[8px] sm:pb-[12px]">
          {/* Slim top bezel notch above the 16:9 screen */}
          <div aria-hidden="true" className="relative mb-1 flex h-3.5 justify-center sm:h-4">
            <div className="flex h-full w-[72px] items-center justify-center rounded-b-[7px] bg-[#0a0a0a] sm:w-[88px]">
              <span className="size-[4px] rounded-full bg-[#1f2937] ring-1 ring-white/10" />
            </div>
          </div>

          <div className="aspect-video overflow-hidden rounded-[9px] bg-[#0a0a0a] ring-1 ring-white/10">
            <video
              ref={videoRef}
              className="h-full w-full cursor-pointer object-cover"
              src={src}
              muted
              loop
              playsInline
              preload="metadata"
              aria-label={ariaLabel}
              onClick={togglePlay}
            />
          </div>
        </div>
      </div>

      {/* Symmetrical silver aluminum lower deck attached directly onto the page */}
      <div style={{ opacity: deckOpacity }}>
        <div aria-hidden="true" className="mx-auto h-[3px] w-[95%] bg-[#141413]" />
        <div
          aria-hidden="true"
          className="relative w-full rounded-b-[14px] border-t border-white/80 bg-gradient-to-b from-[#eaeae5] via-[#d2d2cc] to-[#a3a39c] shadow-[0_20px_36px_-14px_rgba(10,10,10,0.28)] h-[13px] sm:h-[16px]"
        >
          <div className="mx-auto h-[5px] w-20 rounded-b-md bg-gradient-to-b from-[#989892] to-[#c9c9c3] sm:h-[6px] sm:w-28" />
        </div>
      </div>
    </div>
  );
}
