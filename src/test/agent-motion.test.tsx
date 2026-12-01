import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentApprovalCard, StreamingAnswer, ThinkingTrace } from "@/components/ui/agent-motion";
import { rewriteVoiceLine, SelectionActionsBar } from "@/components/ui/selection-actions";
import { PaymentReceiptCelebration } from "@/components/ui/payment-receipt";
import { PixelFireworksHost, triggerPixelFireworks } from "@/components/ui/pixel-fireworks";
import { WaveformPinPlayer } from "@/components/ui/waveform-pin-player";
import { playReadyCue } from "@/lib/ready-sound";

function renderInDom(ui: React.ReactElement) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(ui);
  });
  return {
    container,
    cleanup: () => {
      act(() => root.unmount());
      container.remove();
    },
  };
}

describe("Agent Builder motion primitives", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("ThinkingTrace expands at 800ms, reveals rows at 1400ms, and settles at 3200ms", () => {
    const onSettled = vi.fn();
    const { container, cleanup } = renderInDom(
      <ThinkingTrace
        active="Thinking"
        done="Thought for 4 seconds"
        rows={[
          { primary: "Reading script" },
          { primary: "Scanning vars" },
          { primary: "Matching voice" },
        ]}
        onSettled={onSettled}
      />,
    );

    const head = container.querySelector("button[aria-expanded]");
    expect(head?.getAttribute("aria-expanded")).toBe("false");
    expect(container.textContent).toContain("Thinking");

    act(() => vi.advanceTimersByTime(800));
    expect(head?.getAttribute("aria-expanded")).toBe("true");

    act(() => vi.advanceTimersByTime(600));
    expect(container.textContent).toContain("Reading script");
    expect(container.textContent).toContain("Scanning vars");
    expect(container.textContent).not.toContain("Matching voice");

    act(() => vi.advanceTimersByTime(1800));
    expect(container.textContent).toContain("Matching voice");
    expect(container.textContent).toContain("Thought for 4 seconds");
    expect(onSettled).toHaveBeenCalledTimes(1);

    act(() => vi.advanceTimersByTime(2600));
    expect(head?.getAttribute("aria-expanded")).toBe("false");
    cleanup();
  });

  it("StreamingAnswer streams words at 55ms cadence and invokes onDone", () => {
    const onDone = vi.fn();
    const { container, cleanup } = renderInDom(
      <StreamingAnswer
        tokens={[{ text: "Voice" }, { text: "ready." }]}
        followUps={["Continue"]}
        onDone={onDone}
      />,
    );

    expect(onDone).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(55));
    expect(container.textContent).toContain("Voice");

    act(() => vi.advanceTimersByTime(55));
    expect(container.textContent).toContain("ready.");
    expect(onDone).toHaveBeenCalledTimes(1);
    cleanup();
  });

  it("AgentApprovalCard advances on single-choice pick and calls onSubmitted", () => {
    const onSubmitted = vi.fn();
    const { container, cleanup } = renderInDom(
      <AgentApprovalCard
        questions={[
          { q: "Verify consent?", type: "radio", options: ["Yes", "DNC only"] },
          { q: "Launch?", type: "radio", options: ["Create agent"] },
        ]}
        onSubmitted={onSubmitted}
      />,
    );

    expect(container.textContent).toContain("Verify consent?");
    const yesBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Yes"),
    );
    act(() => {
      yesBtn?.click();
    });
    act(() => vi.advanceTimersByTime(480));
    expect(container.textContent).toContain("Launch?");

    const createBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Create agent"),
    );
    act(() => {
      createBtn?.click();
    });
    act(() => vi.advanceTimersByTime(480));
    expect(onSubmitted).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain("Approved");
    cleanup();
  });

  it("SelectionActionsBar streams rewrite and commits Keep edit", () => {
    const onKeep = vi.fn();
    expect(rewriteVoiceLine("hello world", "Fix grammar")).toBe("Hello world.");

    const { container, cleanup } = renderInDom(
      <SelectionActionsBar
        text="Hello, am I speaking with {customer_name}?"
        languageLabel="Hindi"
        onKeep={onKeep}
      />,
    );

    const improveBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Improve"),
    );
    act(() => {
      improveBtn?.click();
    });
    expect(container.textContent).toContain("Improving");

    act(() => vi.advanceTimersByTime(700));
    act(() => vi.advanceTimersByTime(1500));

    const keepBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Keep"),
    );
    expect(keepBtn).toBeTruthy();
    act(() => {
      keepBtn?.click();
    });
    expect(onKeep).toHaveBeenCalledTimes(1);
    cleanup();
  });

  it("PaymentReceiptCelebration renders receipt details and ready cue handles missing AudioContext cleanly", () => {
    expect(() => playReadyCue("subtle")).not.toThrow();

    const { container, cleanup } = renderInDom(
      <PaymentReceiptCelebration
        subtitle="Pro plan activated."
        receiptNo="ORD123"
        customer="Acme Workspace"
        dateLabel="01/12/2026"
        itemLabel="Pro plan"
        amountLabel="Rs 4,999"
        fields={[{ label: "Credits added", value: "+Rs 5,499", accent: true }]}
      />,
    );

    expect(container.textContent).toContain("Payment successful");
    expect(container.textContent).toContain("PAID");
    expect(container.textContent).toContain("Rs 4,999");
    cleanup();
  });

  it("PixelFireworksHost shows Deal won toast when triggered and WaveformPinPlayer renders 72 bars", () => {
    const { container, cleanup } = renderInDom(
      <>
        <PixelFireworksHost />
        <WaveformPinPlayer seedKey="call-1" label="+91 9876543210" durationSeconds={42} src={null} />
      </>,
    );

    expect(container.querySelectorAll(".h-14 i")).toHaveLength(72);
    expect(container.textContent).toContain("42s");

    act(() => {
      triggerPixelFireworks("Deal won");
    });
    expect(container.textContent).toContain("Deal won");
    cleanup();
  });
});
