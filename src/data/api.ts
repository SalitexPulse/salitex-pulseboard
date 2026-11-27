import sample from "./sample.json";
export type Owner = {
  name: "Basit" | "Ahmed";
  view: "ecommerce" | "business";
  signedAt: number;
  method: "pin" | "passkey";
};
export const getBoard = async () => sample.board;
export const getSales = async (by: "channel" | "city" | "hour" | "collection") =>
  sample[`sales-by-${by}`];
export const getAds = async (_days = 7) => sample["ads-7-days"];
export const getBestSellers = async () => sample.bestsellers;
export const getDesign = async (code: string) =>
  code === "SLX-2231" ? sample["design-SLX-2231"] : null;
export const getStock = async () => sample.stock;
export const getFulfilment = async (_days = 30) => sample.fulfilment;
export const getComplaints = async (_days = 30) => sample.complaints;
export const getOrders = async (_filters: Record<string, string> = {}) => sample["orders-daraz"];
export const getReports = async () => sample.reports;
export const getSettings = async () => sample.settings;
export const getAlerts = async () => sample.alerts;
const read = <T>(key: string, fallback: T): T => {
  try {
    return (JSON.parse(localStorage.getItem(key) || "null") as T) ?? fallback;
  } catch {
    return fallback;
  }
};
export function getSavedOwner(): Owner | null {
  return read<Owner | null>("pulse-session", null);
}
export function saveOwner(owner: Owner | null) {
  if (owner) localStorage.setItem("pulse-session", JSON.stringify(owner));
  else localStorage.removeItem("pulse-session");
}
export function simplePin(pin: string) {
  return (
    /^(\d)\1{5}$/.test(pin) ||
    "01234567890123456789".includes(pin) ||
    "98765432109876543210".includes(pin)
  );
}
export function validateNewPin(pin: string, others: string[]) {
  return /^\d{6}$/.test(pin) && !simplePin(pin) && !others.includes(pin);
}
export const withinTenMinutes = (signedAt: number, now = Date.now()) => now - signedAt < 600_000;
export function nextPinAttempt(attempts: number, now = Date.now()) {
  const count = attempts + 1;
  return { count, triesLeft: Math.max(0, 5 - count), lockUntil: count >= 5 ? now + 60_000 : 0 };
}
export function coverStatus(days: number) {
  return days < 7 ? "red" : days < 10 ? "amber" : "green";
}
export function pins() {
  return read("pulse-pins", { Basit: "111111", Ahmed: "222222" });
}
export async function login(pin: string): Promise<Owner> {
  if (!navigator.onLine) throw new Error("Connect to sign in");
  const values = pins();
  const name = pin === values.Basit ? "Basit" : pin === values.Ahmed ? "Ahmed" : null;
  if (!name) throw new Error("Incorrect PIN");
  const owner: Owner = {
    name,
    view: name === "Basit" ? "ecommerce" : "business",
    signedAt: Date.now(),
    method: "pin",
  };
  saveOwner(owner);
  return owner;
}
export const getMe = async () => getSavedOwner();
export type Device = { id: string; name: string; owner: string; addedAt: number; lastUsed: number };
export function devices(): Device[] {
  return read<Device[]>("pulse-devices", []);
}
export const removeDevice = async (id: string) => {
  localStorage.setItem("pulse-devices", JSON.stringify(devices().filter((d) => d.id !== id)));
};
export const passkeyLoginOptions = async () => ({
  challenge: crypto.getRandomValues(new Uint8Array(32)),
  allowCredentials: devices().map((d) => ({
    id: Uint8Array.from(atob(d.id.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)),
    type: "public-key" as const,
  })),
  userVerification: "required" as const,
  timeout: 60000,
});
export async function passkeyLoginVerify(id: string): Promise<Owner> {
  const device = devices().find((d) => d.id === id);
  if (!device) throw new Error("This device is not registered");
  const name = device.owner === "Ahmed" ? "Ahmed" : "Basit";
  const owner: Owner = {
    name,
    view: name === "Basit" ? "ecommerce" : "business",
    signedAt: Date.now(),
    method: "passkey",
  };
  localStorage.setItem(
    "pulse-devices",
    JSON.stringify(devices().map((d) => (d.id === id ? { ...d, lastUsed: Date.now() } : d))),
  );
  saveOwner(owner);
  return owner;
}
export async function passkeyRegisterOptions(pin?: string) {
  const owner = getSavedOwner();
  if (!owner) throw new Error("Sign in first");
  if (!withinTenMinutes(owner.signedAt) && pin !== pins()[owner.name])
    throw new Error("Enter your current PIN");
  return {
    challenge: crypto.getRandomValues(new Uint8Array(32)),
    rp: { name: "Salitex Pulse" },
    user: { id: new TextEncoder().encode(owner.name), name: owner.name, displayName: owner.name },
    pubKeyCredParams: [
      { type: "public-key" as const, alg: -7 },
      { type: "public-key" as const, alg: -257 },
    ],
    authenticatorSelection: {
      authenticatorAttachment: "platform" as const,
      userVerification: "required" as const,
      residentKey: "preferred" as const,
    },
    timeout: 60000,
  };
}
export async function passkeyRegisterVerify(device: Device) {
  localStorage.setItem("pulse-devices", JSON.stringify([...devices(), device]));
  return device;
}
export async function changePin({ oldPin, newPin }: { oldPin?: string; newPin: string }) {
  const owner = getSavedOwner();
  if (!owner) throw new Error("Sign in first");
  const values = pins();
  if (
    !(owner.method === "passkey" && withinTenMinutes(owner.signedAt)) &&
    oldPin !== values[owner.name]
  )
    throw new Error("Incorrect current PIN");
  if (owner.method === "passkey" && !withinTenMinutes(owner.signedAt) && !oldPin) {
    saveOwner(null);
    throw new Error("Sign in again");
  }
  if (!validateNewPin(newPin, Object.values(values)))
    throw new Error("Choose a unique, non-pattern PIN");
  values[owner.name] = newPin;
  localStorage.setItem("pulse-pins", JSON.stringify(values));
  saveOwner({ ...owner, signedAt: Date.now() });
  return { success: true };
}
export async function downloadReport(id: string) {
  switch (id) {
    case "daily_sales":
    case "platforms":
      return sample["sales-by-channel"].rows;
    case "best_sellers":
    case "doi":
      return sample.bestsellers.rows;
    case "target_vs_actual":
      return sample.board.sales7;
    case "collection_wise":
      return sample["sales-by-collection"].rows;
    case "category_inventory":
      return sample.stock.rows;
    case "marketing_spend":
      return sample["ads-7-days"].perDay;
    case "roi":
      return sample["ads-7-days"].byCampaign;
    case "dispatched_mtd":
      return sample.fulfilment.journey.steps.filter((step) => step.key === "dispatched");
    case "complaints":
      return sample.complaints.latest;
    default:
      throw new Error("Report unavailable");
  }
}
