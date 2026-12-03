import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  ApiError,
  changePin,
  clearDeviceData,
  getMe,
  getSavedOwner,
  login,
  logout,
  saveOwner,
  verifyCurrentPin,
} from "@/data/api";

type Call = { method: string; path: string; body: unknown; init: RequestInit };
let calls: Call[] = [];
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
function server(handler: (c: Call) => Response | Promise<Response>) {
  calls = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string, init: RequestInit = {}) => {
      const c: Call = {
        method: String(init.method ?? "GET"),
        path: String(path),
        body: init.body ? JSON.parse(String(init.body)) : undefined,
        init,
      };
      calls.push(c);
      return handler(c);
    }),
  );
}
beforeEach(() => {
  localStorage.clear();
  saveOwner(null);
});
afterEach(() => vi.unstubAllGlobals());

describe("sign-in goes to the server", () => {
  it("sends the PIN with the cookie settings and the X-Pulse header, and keeps nothing secret", async () => {
    server((c) =>
      c.path === "/api/me"
        ? reply(200, {
            user: { name: "Basit", role: "ecom" },
            via: "pin",
            signedAt: Date.now(),
            devices: [],
          })
        : reply(200, { user: { name: "Basit", role: "ecom" } }),
    );
    const owner = await login("583927");
    expect(owner).toMatchObject({ name: "Basit", view: "ecommerce", method: "pin" });
    const first = calls[0]!;
    expect(first.method).toBe("POST");
    expect(first.path).toBe("/api/login");
    expect(first.body).toEqual({ pin: "583927" });
    expect(first.init.credentials).toBe("same-origin");
    expect((first.init.headers as Record<string, string>)["X-Pulse"]).toBe("1");
    const stored = JSON.stringify(Object.entries(localStorage));
    expect(stored).not.toContain("583927");
    expect(stored).not.toMatch(/token|pin"/i);
    expect(Object.keys(localStorage).sort()).toEqual(["pulse-hint"]);
  });
  it("Ahmed's owner role gets the business view", async () => {
    server(() =>
      reply(200, { user: { name: "Ahmed", role: "owner" }, via: "pin", signedAt: 1, devices: [] }),
    );
    expect(await login("482913")).toMatchObject({ name: "Ahmed", view: "business" });
  });
  it("a wrong PIN throws with the server's tries-left and signs nobody in", async () => {
    server(() => reply(401, { error: "Wrong PIN", left: 3 }));
    const e = await login("000001").catch((x) => x);
    expect(e).toBeInstanceOf(ApiError);
    expect(e.status).toBe(401);
    expect(e.data.left).toBe(3);
    expect(getSavedOwner()).toBeNull();
    expect(localStorage.length).toBe(0);
  });
  it("the lock comes from the server, so clearing the browser cannot reset it", async () => {
    server(() => reply(423, { error: "Too many tries. Try again in 15 min", minutes: 15 }));
    const e = await login("000001").catch((x) => x);
    expect(e.status).toBe(423);
    expect(e.data.minutes).toBe(15);
    localStorage.clear();
    const again = await login("000001").catch((x) => x);
    expect(again.status).toBe(423);
  });
  it("an STL support login (role ops) has no dashboard and is signed straight out", async () => {
    server((c) =>
      c.path === "/api/logout"
        ? reply(200, { ok: true })
        : reply(200, { user: { name: "STL", role: "ops" } }),
    );
    await expect(login("739015")).rejects.toThrow("no dashboard");
    expect(getSavedOwner()).toBeNull();
    expect(calls.map((c) => c.path)).toContain("/api/logout");
  });
  it("offline: sign-in says to connect, without calling the server", async () => {
    server(() => reply(200, {}));
    vi.stubGlobal("navigator", { ...navigator, onLine: false });
    await expect(login("583927")).rejects.toThrow("Connect to sign in");
    expect(calls).toHaveLength(0);
  });
});

describe("who am I, sign-out and expiry", () => {
  it("getMe returns the owner and the Face ID devices from the server", async () => {
    server(() =>
      reply(200, {
        user: { name: "Basit", role: "ecom" },
        via: "passkey",
        signedAt: 5000,
        devices: [
          { id: "d1", device: "iPhone", createdAt: "2026-12-01T10:00:00Z", lastUsedAt: null },
        ],
      }),
    );
    expect(await getMe()).toMatchObject({ name: "Basit", method: "passkey", signedAt: 5000 });
    const { devices } = await import("@/data/api");
    expect(devices()).toEqual([
      expect.objectContaining({ id: "d1", name: "iPhone", owner: "Basit" }),
    ]);
  });
  it("a 401 on getMe means signed out: owner, hint and cached numbers are wiped", async () => {
    localStorage.setItem("pulse-hint", JSON.stringify({ name: "Basit", view: "ecommerce" }));
    localStorage.setItem("pulse-cache", '{"queries":[]}');
    server(() => reply(401, { error: "Please sign in again" }));
    expect(await getMe()).toBeNull();
    expect(localStorage.getItem("pulse-hint")).toBeNull();
    expect(localStorage.getItem("pulse-cache")).toBeNull();
  });
  it("offline with a hint opens the app on cached numbers; offline without one asks to sign in", async () => {
    server(() => {
      throw new TypeError("Failed to fetch");
    });
    expect(await getMe()).toBeNull();
    localStorage.setItem("pulse-hint", JSON.stringify({ name: "Ahmed", view: "business" }));
    expect(await getMe()).toMatchObject({ name: "Ahmed", view: "business", signedAt: 0 });
  });
  it("any later 401 clears the device and announces the sign-out", async () => {
    saveOwner({ name: "Basit", view: "ecommerce", signedAt: 1, method: "pin" });
    localStorage.setItem("pulse-cache", "x");
    const heard = vi.fn();
    window.addEventListener("pulse:signed-out", heard);
    server(() => reply(401, { error: "Please sign in again" }));
    await expect(verifyCurrentPin("583927")).rejects.toBeInstanceOf(ApiError);
    expect(getSavedOwner()).not.toBeNull();
    const { removeDevice } = await import("@/data/api");
    await expect(removeDevice("d1")).rejects.toBeInstanceOf(ApiError);
    expect(getSavedOwner()).toBeNull();
    expect(localStorage.getItem("pulse-cache")).toBeNull();
    expect(heard).toHaveBeenCalledTimes(1);
    window.removeEventListener("pulse:signed-out", heard);
  });
  it("logout tells the server and wipes this device even if the server cannot be reached", async () => {
    saveOwner({ name: "Basit", view: "ecommerce", signedAt: 1, method: "pin" });
    localStorage.setItem("pulse-cache", "x");
    server(() => {
      throw new TypeError("offline");
    });
    await logout();
    expect(getSavedOwner()).toBeNull();
    expect(localStorage.length).toBe(0);
    server(() => reply(200, { ok: true }));
    await logout();
    expect(calls[0]).toMatchObject({ method: "POST", path: "/api/logout" });
  });
  it("clearDeviceData also removes the old demo keys", () => {
    for (const k of ["pulse-pins", "pulse-session", "pulse-devices", "pulse-lock"])
      localStorage.setItem(k, "x");
    clearDeviceData();
    expect(localStorage.length).toBe(0);
  });
});

describe("PIN change", () => {
  it("refuses a simple new PIN before calling the server", async () => {
    server(() => reply(200, {}));
    await expect(changePin({ oldPin: "583927", newPin: "111111" })).rejects.toThrow("non-pattern");
    expect(calls).toHaveLength(0);
  });
  it("sends old and new PIN to the server; without an old PIN it relies on a fresh Face ID session", async () => {
    server(() => reply(200, { ok: true }));
    await changePin({ oldPin: "583927", newPin: "729104" });
    await changePin({ newPin: "729104" });
    expect(calls.map((c) => [c.path, c.body])).toEqual([
      ["/api/pin", { oldPin: "583927", newPin: "729104" }],
      ["/api/pin", { newPin: "729104" }],
    ]);
  });
  it("checking the current PIN goes to the server and surfaces tries left", async () => {
    server(() => reply(401, { error: "Wrong PIN", left: 2 }));
    const e = await verifyCurrentPin("000001").catch((x) => x);
    expect(e.data.left).toBe(2);
    expect(calls[0]).toMatchObject({ path: "/api/pin/verify", body: { pin: "000001" } });
  });
});

describe("no PIN, token or default login is in the code that ships", () => {
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((f) => {
      const p = join(dir, f);
      return statSync(p).isDirectory() ? walk(p) : [p];
    });
  const shipped = walk("src").filter(
    (f) =>
      /\.(ts|tsx|json|css)$/.test(f) &&
      !f.includes(join("src", "test")) &&
      !f.endsWith("routeTree.gen.ts"),
  );
  it("has no default PINs, PIN storage or demo-PIN link", () => {
    expect(shipped.length).toBeGreaterThan(20);
    const forbidden = [
      /["']111111["']/,
      /["']222222["']/,
      /(get|set)Item\(\s*["']pulse-pins/,
      /demo=1/,
      /Basit · 1111/,
    ];
    const hits = shipped.flatMap((f) => {
      const text = readFileSync(f, "utf8");
      return forbidden.filter((r) => r.test(text)).map((r) => `${f} ${r}`);
    });
    expect(hits).toEqual([]);
  });
});
