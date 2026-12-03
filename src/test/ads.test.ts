import { describe, expect, it } from "vitest";
import { costState } from "@/components/pulse/ads";
import sample from "@/data/sample.json";

describe("Ads: daily ad cost against the target", () => {
  it("on target, amber when over, red when 3 or more points over", () => {
    expect(costState(9.5, 10)).toBe("ok");
    expect(costState(10, 10)).toBe("ok"); // equal is still on target
    expect(costState(12.5, 10)).toBe("watch");
    expect(costState(12.9, 10)).toBe("watch");
    expect(costState(13, 10)).toBe("bad");
    expect(costState(15.4, 10)).toBe("bad");
    expect(costState(null, 10)).toBe("none");
  });
  it("the sample week has days in every colour, and the count above target matches", () => {
    const a = sample["ads-7-days"];
    const states = a.perDay.map((d) => costState(d.costPct, a.target));
    expect(new Set(states)).toEqual(new Set(["ok", "watch", "bad"]));
    expect(states.filter((s) => s !== "ok").length).toBe(a.daysOverTarget);
  });
});
