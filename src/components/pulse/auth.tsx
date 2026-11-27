import { useEffect, useState, type ReactNode } from "react";
import {
  Fingerprint,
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
import logo from "@/assets/salitex-logo.svg.asset.json";
import * as api from "@/data/api";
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
  const options = await api.passkeyLoginOptions();
  if (!options.allowCredentials.length) throw new Error("Add this device in Security first");
  const credential = await navigator.credentials.get({ publicKey: options });
  if (!credential) throw new Error("Face ID cancelled");
  return api.passkeyLoginVerify(credential.id);
}
export async function registerBiometric(pin?: string) {
  const options = await api.passkeyRegisterOptions(pin);
  const credential = await navigator.credentials.create({ publicKey: options });
  if (!credential) throw new Error("Face ID cancelled");
  const owner = api.getSavedOwner();
  if (!owner) return;
  await api.passkeyRegisterVerify({
    id: credential.id,
    name: /iPhone|iPad/.test(navigator.userAgent)
      ? "iPhone"
      : /Mac/.test(navigator.userAgent)
        ? "MacBook"
        : "This device",
    owner: owner.name,
    addedAt: Date.now(),
    lastUsed: Date.now(),
  });
  toast.success("Face ID is on");
}
export function OfflineFirst({ retry }: { retry: () => void }) {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <img src={logo.url} className="auth-logo" alt="Salitex" />
        <div className="auth-pulse">Pulse</div>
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
export function PinKeys({
  pin,
  onDigit,
  onDelete,
  disabled = false,
}: {
  pin: string;
  onDigit: (digit: string) => void;
  onDelete: () => void;
  disabled?: boolean;
}) {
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
              className="pin-key"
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
    void biometricAvailable().then(setAvailable);
    try {
      const saved = JSON.parse(localStorage.getItem("pulse-lock") || "{}") as {
        until?: number;
        attempts?: number;
      };
      setLockUntil(saved.until ?? 0);
      setAttempts(saved.attempts ?? 0);
    } catch {
      /* no saved lock */
    }
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (lockUntil > 0 && now >= lockUntil) {
      setLockUntil(0);
      setAttempts(0);
      localStorage.removeItem("pulse-lock");
      setError("");
    }
  }, [now, lockUntil]);
  const submit = async (value: string) => {
    if (busy || now < lockUntil) return;
    setBusy(true);
    try {
      const owner = await api.login(value);
      setError("");
      localStorage.removeItem("pulse-lock");
      onLogin(owner);
    } catch (e) {
      const attempt = api.nextPinAttempt(attempts);
      const n = attempt.count;
      setAttempts(n);
      setError(n >= 5 ? "Try again shortly" : `Incorrect PIN · ${attempt.triesLeft} tries left`);
      if (n >= 5) {
        const until = attempt.lockUntil;
        setLockUntil(until);
        localStorage.setItem("pulse-lock", JSON.stringify({ until, attempts: n }));
      } else localStorage.setItem("pulse-lock", JSON.stringify({ until: 0, attempts: n }));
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
    <div className="auth-page">
      <div className={`auth-card ${error ? "auth-shake" : ""}`} key={attempts}>
        <img src={logo.url} className="auth-logo" alt="Salitex" />
        <div className="auth-pulse">Pulse</div>
        <p className="auth-caption">A quiet moment. A clear picture.</p>
        <h2>{now < lockUntil ? "A little pause" : "Welcome back"}</h2>
        <p className="muted">
          {now < lockUntil
            ? `Try again in ${Math.ceil((lockUntil - now) / 1000)} seconds`
            : "Enter your 6-digit PIN"}
        </p>
        {available && (
          <Button
            variant="outline"
            className="pulse-button mt-5"
            onClick={() => void face()}
            disabled={now < lockUntil}
          >
            <Fingerprint /> {/Mac/.test(navigator.userAgent) ? "Touch ID" : "Face ID"}
          </Button>
        )}
        <PinKeys
          pin={pin}
          onDigit={digit}
          onDelete={() => setPin((p) => p.slice(0, -1))}
          disabled={busy || now < lockUntil}
        />
        <div className="auth-error" aria-live="polite">
          {error}
        </div>
        <Button variant="link" size="sm" onClick={() => setForgot(true)}>
          Forgot PIN?
        </Button>
        <div className="auth-meta">
          <ShieldCheck size={12} className="inline mr-1" /> Private demo · sample numbers only
          <div className="demo-access">
            <span>Basit · 111111</span>
            <span>Ahmed · 222222</span>
          </div>
        </div>
      </div>
      {forgot && (
        <Sheet title="Forgot your PIN?" onClose={() => setForgot(false)}>
          {api.devices().length ? (
            <>
              <p>Use this device to confirm it’s you.</p>
              <Button className="pulse-button" onClick={() => void face(true)}>
                <Fingerprint />
                Use Face ID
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
            api.saveOwner(null);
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
    <Sheet title="Open with Face ID next time?" onClose={onClose}>
      <p>Just you. Just this device.</p>
      <Button
        className="pulse-button w-full"
        onClick={() =>
          void registerBiometric()
            .then(onClose)
            .catch((e) => toast.error(e instanceof Error ? e.message : "Could not enable Face ID"))
        }
      >
        <Fingerprint />
        Yes, enable Face ID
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
        api.saveOwner(null);
        onClose();
        toast.error("Sign in again");
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [recovery, onClose]);
  const next = async (value: string) => {
    if (stage === "old") {
      if (!owner || api.pins()[owner.name] !== value) {
        setError("Incorrect current PIN");
        setPin("");
        return;
      }
      setOldPin(value);
      setStage("new");
      setPin("");
    } else if (stage === "new") {
      if (!api.validateNewPin(value, Object.values(api.pins()))) {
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
          <span
            className={pin.length === 6 && !Object.values(api.pins()).includes(pin) ? "valid" : ""}
          >
            <Check size={12} />A unique PIN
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
