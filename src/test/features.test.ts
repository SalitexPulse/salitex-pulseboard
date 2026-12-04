import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { FEATURES } from "@/lib/pulse/features";

const code = (f: string) => readFileSync(f, "utf8");

describe("feature switches (Huzaifah, 4 Dec)", () => {
  it("quiet hours and size chips are off; sales by city and by hour stay on", () => {
    expect(FEATURES.quietHours).toBe(false);
    expect(FEATURES.sizeChips).toBe(false);
    expect(FEATURES.salesByCity).toBe(true);
    expect(FEATURES.salesByHour).toBe(true);
  });
  it("the hidden things are only drawn behind their switch", () => {
    expect(code("src/components/pulse/targets.tsx")).toMatch(/FEATURES\.quietHours && \(/);
    const visuals = code("src/components/pulse/visuals.tsx");
    expect(visuals.split("FEATURES.sizeChips").length - 1).toBeGreaterThanOrEqual(3);
    expect(code("src/components/pulse/details.tsx")).toContain("FEATURES.salesByCity");
    expect(code("src/components/pulse/details.tsx")).toContain("FEATURES.salesByHour");
  });
});

describe("Settings is a few quiet rows", () => {
  it("none of the old clutter is left in the Settings code", () => {
    const targets = code("src/components/pulse/targets.tsx");
    const auth = code("src/components/pulse/auth.tsx");
    const screens = code("src/components/pulse/screens.tsx");
    expect(auth).not.toContain("simulated in this demo");
    expect(auth).not.toContain("<h2>Security</h2>");
    expect(auth).not.toContain("Face ID devices");
    expect(targets).not.toContain("your number");
    expect(targets).not.toContain("RuleSection");
    expect(screens).not.toContain('title="Sign-in & devices"');
  });
  it("Sign out is on Settings and tells the app to clear itself", () => {
    const auth = code("src/components/pulse/auth.tsx");
    expect(auth).toContain("Sign out");
    expect(auth).toContain('"pulse:signed-out"');
  });
});
