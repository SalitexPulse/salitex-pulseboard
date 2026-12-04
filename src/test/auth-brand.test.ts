import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { biometricKind, pinKeyFor } from "@/components/pulse/auth";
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
    expect(leaf).not.toMatch(/#231f20|#000(000)?(?![0-9a-f])|black/i);
    expect(readFileSync("src/components/pulse/login-scene.tsx", "utf8")).toContain(
      'fill="currentColor"',
    );
  });
  it("sign-in defaults are the decided ones", () => {
    expect(LOGIN_PHONE_STYLE).toBe("glass-live");
    expect(["rose", "emerald"]).toContain(LOGIN_THEME);
  });
});

describe("Face ID or Touch ID wording and icon", () => {
  const IPHONE =
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1";
  const MAC =
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15";
  const WINDOWS =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36";
  it("an iPhone is Face ID even though its browser string says Mac", () => {
    expect(biometricKind(IPHONE)).toBe("Face ID");
  });
  it("a Mac is Touch ID, a Windows laptop shows Face ID", () => {
    expect(biometricKind(MAC)).toBe("Touch ID");
    expect(biometricKind(WINDOWS)).toBe("Face ID");
  });
  it("the sign-in code no longer draws a fingerprint for Face ID", () => {
    const code = readFileSync("src/components/pulse/auth.tsx", "utf8");
    const fingerprints = code.split("<Fingerprint").length - 1; // only inside BiometricIcon, for Touch ID
    expect(fingerprints).toBe(1);
    expect(code).toContain("<ScanFace");
  });
});
