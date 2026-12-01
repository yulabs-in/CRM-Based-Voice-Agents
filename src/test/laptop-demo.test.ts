import { describe, expect, it } from "vitest";
import { computeLaptopOpenProgress } from "@/components/app/LaptopDemoPlayer";

describe("computeLaptopOpenProgress", () => {
  it("stays closed when below viewport entry and opens to 1 when centered", () => {
    expect(computeLaptopOpenProgress(1000, 400, 900)).toBe(0);
    expect(computeLaptopOpenProgress(300, 400, 900)).toBe(1);
  });

  it("closes smoothly when scrolled past above the viewport", () => {
    const midExit = computeLaptopOpenProgress(-240, 400, 900);
    expect(midExit).toBeGreaterThan(0);
    expect(midExit).toBeLessThan(1);
    expect(computeLaptopOpenProgress(-400, 400, 900)).toBe(0);
  });
});
