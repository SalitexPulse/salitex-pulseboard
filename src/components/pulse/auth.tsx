import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Fingerprint,
  ScanFace,
  Delete,
  X,
  ShieldCheck,
  Check,
  Smartphone,
  Trash2,
  Plus,
  Wifi,
  Pencil,
  LockKeyhole,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { BrandMark } from "./brand";
import { Bouquet, LoginBackdrop, LOGIN_PHONE_STYLE, LOGIN_THEME } from "./login-scene";
import * as api from "@/data/api";
/** "Face ID" everywhere except a Mac, which has Touch ID. (An iPhone's browser string also contains "Mac", so check it first.) */
export const biometricKind = (ua: string = navigator.userAgent): "Face ID" | "Touch ID" =>
  /iPhone|iPad|iPod/.test(ua) ? "Face ID" : /Macintosh/.test(ua) ? "Touch ID" : "Face ID";
export function BiometricIcon({ size = 24 }: { size?: number }) {
  return biometricKind() === "Touch ID" ? <Fingerprint size={size} /> : <ScanFace size={size} />;
}
export async function biometricAvailable() {
  try {
    return (
      typeof PublicKeyCredential !== "undefined" &&
      (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())
    );
  } catch {
    return false;
  }
}
export async function biometricSignIn() {
  return api.passkeyLogin();
}
const deviceName = () =>
  /iPhone|iPad/.test(navigator.userAgent)
    ? "iPhone"
    : /Mac/.test(navigator.userAgent)
      ? "MacBook"
      : "This device";
export async function registerBiometric(pin?: string) {
  await api.passkeyRegister(pin, deviceName());
  toast.success("Face ID is on");
}
export function OfflineFirst({ retry }: { retry: () => void }) {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <BrandMark size="lg" />
        <div className="stitch-animation" aria-hidden="true">
          <span className="thread" />
          <Pencil className="needle" size={28} />
          <Wifi className="wifi" size={33} />
        </div>
        <h2>You’re offline</h2>
        <p className="auth-caption">Your numbers will appear as soon as you’re connected</p>
        <Button className="pulse-button" onClick={retry}>
          Try again
        </Button>
      </div>
    </div>
  );
}
/** Which keyboard key a keypad press maps to; null for keys the keypad ignores. */
export function pinKeyFor(e: Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "altKey">) {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  if (/^[0-9]$/.test(e.key)) return e.key;
  if (e.key === "Backspace") return "delete";
  if (e.key === "Enter") return "enter";
  return null;
}
export function PinKeys({
  pin,
  onDigit,
  onDelete,
  onEnter,
  disabled = false,
}: {
  pin: string;
  onDigit: (digit: string) => void;
  onDelete: () => void;
  onEnter?: () => void;
  disabled?: boolean;
}) {
  const [pressed, setPressed] = useState("");
  const latest = useRef({ pin, onDigit, onDelete, onEnter, disabled });
  latest.current = { pin, onDigit, onDelete, onEnter, disabled };
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onKey = (e: KeyboardEvent) => {
      const key = pinKeyFor(e);
      if (!key || (e.repeat && key !== "delete")) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const cur = latest.current;
      if (cur.disabled) return;
      if (key === "enter") {
        if (cur.pin.length === 6) cur.onEnter?.();
        return;
      }
      e.preventDefault();
      setPressed(key);
      clearTimeout(timer);
      timer = setTimeout(() => setPressed(""), 140);
      if (key === "delete") cur.onDelete();
      else cur.onDigit(key);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      clearTimeout(timer);
    };
  }, []);
  return (
    <>
      <div className="pin-dots" aria-label={`${pin.length} of 6 digits entered`}>
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} className={i < pin.length ? "filled" : ""} />
        ))}
      </div>
      <div className="pin-keypad">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "delete"].map((key, i) =>
          key === "" ? (
            <span key={i} />
          ) : (
            <Button
              key={key}
              variant="ghost"
              className={`pin-key ${pressed === key ? "pressed" : ""}`}
              disabled={disabled}
              aria-label={key === "delete" ? "Delete digit" : key}
              onClick={() => (key === "delete" ? onDelete() : onDigit(key))}
            >
              {key === "delete" ? <Delete /> : key}
            </Button>
          ),
        )}
      </div>
    </>
  );
}
export function Login({ onLogin }: { onLogin: (owner: api.Owner) => void }) {
  const [theme, phoneStyle] = (() => {
    const q = new URLSearchParams(window.location.search);
    return [
      q.get("login") === "emerald" ? "emerald" : q.get("login") === "rose" ? "rose" : LOGIN_THEME,
      q.get("login-phone") === "current" ? "current" : LOGIN_PHONE_STYLE,
    ];
  })();
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [lockUntil, setLockUntil] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [available, setAvailable] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [reset, setReset] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void Promise.all([biometricAvailable(), api.passkeysEnabled()]).then(([device, server]) =>
      setAvailable(device && server),
    );
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (lockUntil > 0 && now >= lockUntil) {
      setLockUntil(0);
      setError("");
    }
  }, [now, lockUntil]);
  const submit = async (value: string) => {
    if (busy || now < lockUntil) return;
    setBusy(true);
    try {
      const owner = await api.login(value);
      setError("");
      onLogin(owner);
    } catch (e) {
      setAttempts((n) => n + 1);
      if (e instanceof api.ApiError && e.status === 423) {
        const minutes = Number(e.data["minutes"]) || 15;
        setLockUntil(Date.now() + minutes * 60_000);
        setError(`Try again in ${minutes} min`);
      } else if (e instanceof api.ApiError && e.status === 401) {
        const left = Number(e.data["left"]);
        setError(Number.isFinite(left) ? `Incorrect PIN · ${left} tries left` : "Incorrect PIN");
      } else setError(e instanceof Error ? e.message : "Could not sign in");
      setPin("");
    } finally {
      setBusy(false);
    }
  };
  const digit = (n: string) => {
    if (pin.length >= 6) return;
    const next = pin + n;
    setPin(next);
    if (next.length === 6) void submit(next);
  };
  const face = async (recovery = false) => {
    try {
      const owner = await biometricSignIn();
      if (recovery) {
        setForgot(false);
        setReset(true);
      } else onLogin(owner);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Face ID unavailable");
    }
  };
  return (
    <div className="auth-stage" data-theme={theme} data-phone={phoneStyle}>
      <LoginBackdrop />
      <div className={`auth-split ${error ? "auth-shake" : ""}`} key={attempts}>
        <svg
          className="auth-curve"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0,0 H55 C63,19 41,35 53,55 C64,76 50,90 58,100 H0 Z" />
        </svg>
        <section className="auth-light">
          <BrandMark size="lg" />
          <Bouquet />
          <p className="auth-tagline">A quiet moment. A clear picture.</p>
        </section>
        <section className="auth-form">
          <h2>{now < lockUntil ? "A little pause" : "Welcome back"}</h2>
          <p className="auth-sub">
            {now < lockUntil
              ? `Try again in ${Math.ceil((lockUntil - now) / 1000)} seconds`
              : "Enter your 6-digit PIN"}
          </p>
          {available && (
            <Button
              variant="outline"
              className="pulse-button auth-face"
              onClick={() => void face()}
              disabled={now < lockUntil}
            >
              <BiometricIcon /> {biometricKind()}
            </Button>
          )}
          <PinKeys
            pin={pin}
            onDigit={digit}
            onDelete={() => setPin((p) => p.slice(0, -1))}
            onEnter={() => void submit(pin)}
            disabled={busy || now < lockUntil || forgot || reset}
          />
          <div className="auth-error" aria-live="polite">
            {error}
          </div>
          <Button variant="link" size="sm" className="auth-forgot" onClick={() => setForgot(true)}>
            Forgot PIN?
          </Button>
          <div className="auth-meta">
            <ShieldCheck size={12} className="inline mr-1" /> Salitex Pulse · Confidential
          </div>
        </section>
      </div>
      {forgot && (
        <Sheet title="Forgot your PIN?" onClose={() => setForgot(false)}>
          {api.faceIdHint() ? (
            <>
              <p>Use this device to confirm it’s you.</p>
              <Button className="pulse-button" onClick={() => void face(true)}>
                <BiometricIcon />
                Use {biometricKind()}
              </Button>
            </>
          ) : (
            <>
              <p>Ask STL to reset your PIN</p>
              <Button variant="outline" className="pulse-button" disabled>
                WhatsApp · not connected
              </Button>
            </>
          )}
        </Sheet>
      )}
      {reset && (
        <ChangePin
          recovery
          onClose={() => {
            setReset(false);
            void api.logout();
          }}
          onComplete={() => {
            setReset(false);
            const owner = api.getSavedOwner();
            if (owner) onLogin(owner);
          }}
        />
      )}
    </div>
  );
}
export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="auth-sheet" onClick={onClose}>
      <div
        className="auth-sheet-card"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <Button
          variant="ghost"
          size="icon"
          className="icon-button close"
          aria-label="Close"
          onClick={onClose}
        >
          <X />
        </Button>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}
export function BiometricPrompt({ onClose }: { onClose: () => void }) {
  return (
    <Sheet title={`Open with ${biometricKind()} next time?`} onClose={onClose}>
      <p>Just you. Just this device.</p>
      <Button
        className="pulse-button w-full"
        onClick={() =>
          void registerBiometric()
            .then(onClose)
            .catch((e) => toast.error(e instanceof Error ? e.message : "Could not enable Face ID"))
        }
      >
        <BiometricIcon />
        Yes, enable {biometricKind()}
      </Button>
      <Button
        variant="link"
        className="mt-3"
        onClick={() => {
          localStorage.setItem("pulse-no-biometric", "1");
          onClose();
        }}
      >
        Not now
      </Button>
    </Sheet>
  );
}
export function ChangePin({
  onClose,
  onComplete,
  recovery = false,
}: {
  onClose: () => void;
  onComplete: () => void;
  recovery?: boolean;
}) {
  const owner = api.getSavedOwner();
  const skip = recovery || (owner?.method === "passkey" && api.withinTenMinutes(owner.signedAt));
  const [stage, setStage] = useState(skip ? "new" : "old");
  const [pin, setPin] = useState("");
  const [oldPin, setOldPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    if (!recovery) return;
    const timer = setInterval(() => {
      const session = api.getSavedOwner();
      if (!session || !api.withinTenMinutes(session.signedAt)) {
        void api.logout();
        onClose();
        toast.error("Sign in again");
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [recovery, onClose]);
  const next = async (value: string) => {
    if (stage === "old") {
      try {
        await api.verifyCurrentPin(value);
      } catch (e) {
        const left = e instanceof api.ApiError ? Number(e.data["left"]) : NaN;
        setError(
          e instanceof api.ApiError && e.status === 423
            ? e.message
            : Number.isFinite(left)
              ? `Incorrect current PIN · ${left} tries left`
              : e instanceof Error
                ? e.message
                : "Could not check your PIN",
        );
        setPin("");
        return;
      }
      setOldPin(value);
      setStage("new");
      setPin("");
      setError("");
    } else if (stage === "new") {
      if (!api.validateNewPin(value)) {
        setError("Choose a unique, non-pattern PIN");
        setPin("");
        return;
      }
      setNewPin(value);
      setStage("confirm");
      setPin("");
      setError("");
    } else {
      if (value !== newPin) {
        setError("PINs don’t match");
        setPin("");
        return;
      }
      try {
        await api.changePin(oldPin ? { oldPin, newPin } : { newPin });
        toast.success("New PIN saved");
        onComplete();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not save PIN");
        setPin("");
      }
    }
  };
  return (
    <Sheet
      title={
        stage === "old" ? "Current PIN" : stage === "new" ? "Set a new PIN" : "Confirm your PIN"
      }
      onClose={onClose}
    >
      <PinKeys
        pin={pin}
        onDigit={(d) => {
          const value = pin + d;
          setPin(value);
          if (value.length === 6) void next(value);
        }}
        onDelete={() => setPin((p) => p.slice(0, -1))}
        onEnter={() => void next(pin)}
      />
      {stage === "new" && (
        <div className="pin-checks">
          <span className={pin.length === 6 ? "valid" : ""}>
            <Check size={12} />6 digits
          </span>
          <span className={pin.length === 6 && !api.simplePin(pin) ? "valid" : ""}>
            <Check size={12} />
            Not a simple pattern
          </span>
        </div>
      )}
      <div className="auth-error">{error}</div>
    </Sheet>
  );
}
export function Security() {
  const [list, setList] = useState<api.Device[]>([]);
  const [available, setAvailable] = useState(false);
  const [change, setChange] = useState(false);
  const [adding, setAdding] = useState(false);
  const [pin, setPin] = useState("");
  useEffect(() => {
    setList(api.devices());
    void biometricAvailable().then(setAvailable);
  }, []);
  const add = async (currentPin?: string) => {
    try {
      await registerBiometric(currentPin);
      setList(api.devices());
      setAdding(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not add device");
      setPin("");
    }
  };
  return (
    <>
      <div className="section-title">
        <h2>Security</h2>
        <ShieldCheck size={23} className="text-primary" />
      </div>
      <h3>Face ID devices</h3>
      {list
        .filter((d) => d.owner === api.getSavedOwner()?.name)
        .map((d) => (
          <div className="security-row" key={d.id}>
            <Smartphone className="text-muted-foreground" />
            <div className="security-text">
              <strong>{d.name}</strong>
              <small>
                Added {new Date(d.addedAt).toLocaleDateString()} · last used{" "}
                {new Date(d.lastUsed).toLocaleDateString()}
              </small>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Remove ${d.name}`}
              onClick={() => void api.removeDevice(d.id).then(() => setList(api.devices()))}
            >
              <Trash2 />
            </Button>
          </div>
        ))}
      {!list.length && <p className="muted my-5">No devices added yet</p>}
      <Button
        variant="outline"
        className="pulse-button mt-5"
        disabled={!available}
        onClick={() => {
          const owner = api.getSavedOwner();
          if (owner && api.withinTenMinutes(owner.signedAt)) void add();
          else setAdding(true);
        }}
      >
        <Plus />
        Add this device
      </Button>
      {!available && <p className="muted mt-3">Face ID isn’t available on this device</p>}
      <div className="security-row mt-5">
        <LockKeyhole />
        <div className="security-text">
          <strong>Sign-in PIN</strong>
          <small>Six digits, known only to you</small>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="pulse-button"
          onClick={() => setChange(true)}
        >
          Change PIN
        </Button>
      </div>
      {change && <ChangePin onClose={() => setChange(false)} onComplete={() => setChange(false)} />}{" "}
      {adding && (
        <Sheet title="Confirm your PIN" onClose={() => setAdding(false)}>
          <PinKeys
            pin={pin}
            onDelete={() => setPin((p) => p.slice(0, -1))}
            onDigit={(d) => {
              const value = pin + d;
              setPin(value);
              if (value.length === 6) void add(value);
            }}
          />
        </Sheet>
      )}
      <p className="auth-meta">Device security is simulated in this demo.</p>
    </>
  );
}
