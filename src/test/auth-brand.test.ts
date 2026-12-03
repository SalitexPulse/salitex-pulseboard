import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { pinKeyFor } from "@/components/pulse/auth";
import { LEAF_PATH, LOGIN_PHONE_STYLE, LOGIN_THEME } from "@/components/pulse/login-scene";

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

describe("keyboard PIN entry", () => {
  const ev = (key: string, mods: Partial<Record<"ctrlKey" | "metaKey" | "altKey", boolean>> = {}) =>
    pinKeyFor({ key, ctrlKey: false, metaKey: false, altKey: false, ...mods });
  it("maps digits (top row and numpad both send 0-9), Backspace and Enter", () => {
    expect(ev("7")).toBe("7");
    expect(ev("0")).toBe("0");
    expect(ev("Backspace")).toBe("delete");
    expect(ev("Enter")).toBe("enter");
  });
  it("ignores letters, other keys and shortcuts", () => {
    expect(ev("a")).toBeNull();
    expect(ev("Tab")).toBeNull();
    expect(ev("-")).toBeNull();
    expect(ev("1", { ctrlKey: true })).toBeNull();
    expect(ev("1", { metaKey: true })).toBeNull();
  });
});

describe("logo", () => {
  it("never points at a Lovable-only asset path (it 404s on Vercel)", () => {
    const hits = [...walk("src"), "index.html", ...walk("public")]
      .filter((f) => !f.endsWith(".test.ts") && !/\.(png|ico|jpg)$/.test(f))
      .filter((f) => {
        try {
          return readFileSync(f, "utf8").includes("__l5e");
        } catch {
          return false;
        }
      });
    expect(hits).toEqual([]);
  });
  it("the logo file is shipped from public/", () => {
    expect(statSync("public/salitex-logo.svg").size).toBeGreaterThan(1000);
  });
});

describe("the Salitex leaf", () => {
  const logo = readFileSync("public/salitex-logo.svg", "utf8");
  const leaf = readFileSync("public/leaf.svg", "utf8");
  it("is exactly the mark above the I in the logo, in one place", () => {
    expect(logo).toContain(`d="${LEAF_PATH}"`);
    expect(leaf).toContain(`d="${LEAF_PATH}"`);
  });
  it("is never black: the file is tinted and the component uses the surrounding colour", () => {
    expect(leaf).not.toMatch(/#231f20|#000(000)?|black/i);
    expect(readFileSync("src/components/pulse/login-scene.tsx", "utf8")).toContain(
      'fill="currentColor"',
    );
  });
  it("sign-in defaults are the decided ones", () => {
    expect(LOGIN_PHONE_STYLE).toBe("glass-live");
    expect(["rose", "emerald"]).toContain(LOGIN_THEME);
  });
});
