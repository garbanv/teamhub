"use client";

import * as React from "react";
import { BellOff, BellRing, Loader2, Smartphone } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type DeviceState =
  | "checking"
  | "unsupported"
  | "needs-install"
  | "denied"
  | "off"
  | "on";

type Toggles = {
  pushOnAssigned: boolean;
  pushOnComment: boolean;
  pushOnMention: boolean;
};

const swUrl =
  process.env.NODE_ENV === "production" ? "/sw.js" : "/sw.js?dev=1";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return output;
}

function isIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

async function currentSubscription() {
  const registration = await navigator.serviceWorker.getRegistration("/");
  return (await registration?.pushManager.getSubscription()) ?? null;
}

async function savePreferences(patch: Record<string, boolean>) {
  const response = await fetch("/api/me/preferences", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  const data = (await response.json()) as { error?: string };
  if (!response.ok) throw new Error(data.error || "Could not save.");
}

export function PushNotificationsSetting({
  vapidPublicKey,
  initialValue,
}: {
  vapidPublicKey: string | null;
  initialValue: Toggles;
}) {
  const [device, setDevice] = React.useState<DeviceState>("checking");
  const [toggles, setToggles] = React.useState(initialValue);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    async function check() {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        setDevice(isIos() && !isStandalone() ? "needs-install" : "unsupported");
        return;
      }
      if (Notification.permission === "denied") {
        setDevice("denied");
        return;
      }
      const subscription = await currentSubscription().catch(() => null);
      if (!cancelled) setDevice(subscription ? "on" : "off");
    }
    void check();
    return () => {
      cancelled = true;
    };
  }, []);

  async function enableDevice() {
    if (!vapidPublicKey || busy) return;
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setDevice(permission === "denied" ? "denied" : "off");
        return;
      }
      await navigator.serviceWorker.register(swUrl, { scope: "/" });
      const registration = await navigator.serviceWorker.ready;
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
        }));

      const response = await fetch("/api/me/push-subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error || "Could not enable push notifications.");
      }

      // Turning on a device with every event switched off would do nothing.
      if (!Object.values(toggles).some(Boolean)) {
        const next = {
          pushOnAssigned: true,
          pushOnComment: true,
          pushOnMention: true,
        };
        await savePreferences(next);
        setToggles(next);
      }
      setDevice("on");
      toast.success("Push notifications are on for this device.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not enable push notifications.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function disableDevice() {
    if (busy) return;
    setBusy(true);
    try {
      const subscription = await currentSubscription();
      if (subscription) {
        await fetch("/api/me/push-subscriptions", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        });
        await subscription.unsubscribe();
      }
      setDevice("off");
      toast.success("Push notifications are off for this device.");
    } catch {
      toast.error("Could not turn off push notifications.");
    } finally {
      setBusy(false);
    }
  }

  async function toggle(key: keyof Toggles) {
    const previous = toggles;
    const next = { ...toggles, [key]: !toggles[key] };
    setToggles(next);
    try {
      await savePreferences({ [key]: next[key] });
    } catch (error) {
      setToggles(previous);
      toast.error(error instanceof Error ? error.message : "Could not save.");
    }
  }

  if (!vapidPublicKey) {
    return (
      <p className="p-4 text-[0.75rem] text-muted-foreground sm:p-5">
        Push notifications aren&apos;t set up on this TeamHub server yet. An admin
        needs to add VAPID keys to the server configuration.
      </p>
    );
  }

  return (
    <div className="divide-y divide-border/60">
      <div className="flex flex-wrap items-center gap-3 p-4 sm:px-5">
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-md",
            device === "on"
              ? "bg-success/12 text-success"
              : "bg-muted text-muted-foreground",
          )}
        >
          {device === "on" ? (
            <BellRing className="size-4" />
          ) : device === "needs-install" ? (
            <Smartphone className="size-4" />
          ) : (
            <BellOff className="size-4" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[0.8125rem] font-medium">This device</p>
          <p className="mt-0.5 text-[0.7188rem] leading-4 text-muted-foreground">
            {device === "checking" && "Checking…"}
            {device === "on" && "Notifications will appear on this device."}
            {device === "off" &&
              "Allow notifications to get them on this device."}
            {device === "denied" &&
              "Notifications are blocked for TeamHub in this browser. Allow them in the site settings, then reload."}
            {device === "needs-install" &&
              "On iPhone and iPad, add TeamHub to your Home Screen first, then open it from there to turn on notifications."}
            {device === "unsupported" &&
              "This browser doesn't support push notifications."}
          </p>
        </div>
        {device === "off" && (
          <Button size="sm" onClick={enableDevice} disabled={busy}>
            {busy && <Loader2 className="size-3.5 animate-spin" />}
            Enable on this device
          </Button>
        )}
        {device === "on" && (
          <Button
            size="sm"
            variant="outline"
            onClick={disableDevice}
            disabled={busy}
          >
            {busy && <Loader2 className="size-3.5 animate-spin" />}
            Turn off
          </Button>
        )}
      </div>

      <SwitchRow
        label="A task is created and assigned to me"
        description="When someone else creates a task with you as an assignee."
        checked={toggles.pushOnAssigned}
        onChange={() => toggle("pushOnAssigned")}
      />
      <SwitchRow
        label="Someone comments on my task"
        description="New comments on tasks you're assigned to, except your own."
        checked={toggles.pushOnComment}
        onChange={() => toggle("pushOnComment")}
      />
      <SwitchRow
        label="Someone mentions me"
        description="When someone @mentions you in a comment, on any task."
        checked={toggles.pushOnMention}
        onChange={() => toggle("pushOnMention")}
      />
    </div>
  );
}

function SwitchRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 p-4 sm:px-5">
      <span className="min-w-0 flex-1">
        <span className="block text-[0.8125rem] font-medium">{label}</span>
        <span className="mt-0.5 block text-[0.7188rem] leading-4 text-muted-foreground">
          {description}
        </span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={onChange}
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
          checked ? "bg-primary" : "bg-muted-foreground/25",
        )}
      >
        <span
          className={cn(
            "inline-block size-4 rounded-full bg-background shadow-sm transition-transform",
            checked ? "translate-x-[1.125rem]" : "translate-x-0.5",
          )}
        />
      </button>
    </label>
  );
}

type EmailToggles = {
  emailOnAssigned: boolean;
  emailOnComment: boolean;
  emailOnMention: boolean;
};

export function EmailNotificationsSetting({
  emailConfigured,
  initialValue,
}: {
  emailConfigured: boolean;
  initialValue: EmailToggles;
}) {
  const [toggles, setToggles] = React.useState(initialValue);

  async function toggle(key: keyof EmailToggles) {
    const previous = toggles;
    const next = { ...toggles, [key]: !toggles[key] };
    setToggles(next);
    try {
      await savePreferences({ [key]: next[key] });
    } catch (error) {
      setToggles(previous);
      toast.error(error instanceof Error ? error.message : "Could not save.");
    }
  }

  if (!emailConfigured) {
    return (
      <p className="p-4 text-[0.75rem] text-muted-foreground sm:p-5">
        Email isn&apos;t set up on this TeamHub server yet. An admin needs to add
        SMTP settings to the server configuration.
      </p>
    );
  }

  return (
    <div className="divide-y divide-border/60">
      <SwitchRow
        label="A task is created and assigned to me"
        description="When someone else creates a task with you as an assignee."
        checked={toggles.emailOnAssigned}
        onChange={() => toggle("emailOnAssigned")}
      />
      <SwitchRow
        label="Someone comments on my task"
        description="New comments on tasks you're assigned to, except your own."
        checked={toggles.emailOnComment}
        onChange={() => toggle("emailOnComment")}
      />
      <SwitchRow
        label="Someone mentions me"
        description="When someone @mentions you in a comment, on any task."
        checked={toggles.emailOnMention}
        onChange={() => toggle("emailOnMention")}
      />
    </div>
  );
}
