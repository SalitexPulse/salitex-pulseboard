import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { pinKeyFor } from "@/components/pulse/auth";
import { biometricFor } from "@/lib/pulse/biometric";
import { LEAF_PATH, LOGIN_GLASS } from "@/components/pulse/login-scene";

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
  it("sign-in has one glass card on every size: variant A (thick) is the default", () => {
    expect(LOGIN_GLASS).toBe("frame");
  });
});

describe("biometric wording and icon follow the device (real browser strings)", () => {
  const UA = {
    iphone:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
    ipadOld:
      "Mozilla/5.0 (iPad; CPU OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1",
    macSafari:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
    macChrome:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    winChrome:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    winEdge:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 Edg/124.0.0.0",
    android:
      "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
    linux: "Mozilla/5.0 (X11; Linux x86_64; rv:125.0) Gecko/20100101 Firefox/125.0",
  };
  const show = (b: ReturnType<typeof biometricFor>) => [b.label, b.icon, b.deviceName];
  it("an iPhone is Face ID with the face icon, even though its text says Mac OS X", () => {
    expect(show(biometricFor(UA.iphone))).toEqual(["Face ID", "face", "iPhone"]);
  });
  it("an iPad is Face ID, in both its old and its desktop-style browser text", () => {
    expect(show(biometricFor(UA.ipadOld))).toEqual(["Face ID", "face", "iPad"]);
    expect(show(biometricFor(UA.macSafari, { maxTouchPoints: 5 }))).toEqual([
      "Face ID",
      "face",
      "iPad",
    ]);
  });
  it("a Mac (no touch screen) is Touch ID with the fingerprint, in Safari and Chrome", () => {
    expect(show(biometricFor(UA.macSafari, { maxTouchPoints: 0 }))).toEqual([
      "Touch ID",
      "finger",
      "Mac",
    ]);
    expect(show(biometricFor(UA.macChrome, { platform: "macOS" }))).toEqual([
      "Touch ID",
      "finger",
      "Mac",
    ]);
  });
  it("Windows is Windows Hello with the fingerprint, in Chrome and Edge", () => {
    expect(show(biometricFor(UA.winChrome, { platform: "Windows" }))).toEqual([
      "Windows Hello",
      "finger",
      "Windows laptop",
    ]);
    expect(show(biometricFor(UA.winEdge))).toEqual(["Windows Hello", "finger", "Windows laptop"]);
  });
  it("Android is Fingerprint", () => {
    expect(show(biometricFor(UA.android, { platform: "Android" }))).toEqual([
      "Fingerprint",
      "finger",
      "Android phone",
    ]);
  });
  it("anything else says Biometric sign-in", () => {
    expect(show(biometricFor(UA.linux))).toEqual(["Biometric sign-in", "finger", "This device"]);
    expect(biometricFor("", { platform: "Chrome OS" }).label).toBe("Biometric sign-in");
  });
  it("the browser's own platform hint wins over the user agent text", () => {
    expect(biometricFor(UA.linux, { platform: "Windows" }).label).toBe("Windows Hello");
    expect(biometricFor(UA.winChrome, { platform: "Android" }).label).toBe("Fingerprint");
  });
  it("no screen or message hard-codes Face ID any more (only the helper knows the names)", () => {
    for (const f of [
      "src/components/pulse/auth.tsx",
      "src/data/api.ts",
      "src/components/pulse/screens.tsx",
    ]) {
      const code = readFileSync(f, "utf8")
        .split("\n")
        .filter((l) => !/^\s*(\/\/|\/\*|\*)/.test(l));
      expect(
        code.filter((l) => l.includes("Face ID")),
        f,
      ).toEqual([]);
    }
  });
  it("the face-scan icon is used for Face ID and the fingerprint only for the others", () => {
    const code = readFileSync("src/components/pulse/auth.tsx", "utf8");
    expect(code.split("<Fingerprint").length - 1).toBe(1);
    expect(code).toContain("<ScanFace");
  });
});
