"use client";

import { ArrowLeft, ChevronRight, Settings, UserRound } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { SettingsForm } from "@/components/settings-form";
import { SignOutButton } from "@/components/sign-out-button";
import type { SettingsView } from "@/lib/settings";
import { cn } from "@/lib/utils";

type AccountMenuProps = {
  user: { name: string; email?: string | null };
  settings: SettingsView | null;
};

/**
 * The account control: one circular block beside the theme switch. It opens a
 * popover holding who you are, the AI-provider settings and sign-out, so the
 * header keeps a single account entry point instead of a name and two buttons.
 * Settings opens as a second view inside the same popover, not a second menu.
 */
export function AccountMenu({ user, settings }: AccountMenuProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"account" | "settings">("account");

  const name = user.name.trim() || "Your account";
  const initial = name.charAt(0).toUpperCase();

  // Close on outside click or Escape; Escape returns focus to the trigger.
  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Land keyboard focus on the panel, or on Back once the settings view opens.
  useEffect(() => {
    if (!open) return;
    if (view === "settings") backRef.current?.focus();
    else panelRef.current?.focus();
  }, [open, view]);

  function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    setView("account");
    setOpen(true);
  }

  return (
    <div className="relative" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        aria-label="Account"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={toggle}
        className={cn(
          "hard-shadow grid size-11 shrink-0 place-items-center rounded-full border border-strong/80 bg-background text-muted-foreground transition-colors hover:border-primary hover:text-primary",
          open && "border-primary text-primary",
        )}
      >
        <UserRound className="size-4" />
      </button>

      {open && (
        <div
          id={panelId}
          ref={panelRef}
          role="dialog"
          aria-label={view === "settings" ? "Settings" : "Account"}
          tabIndex={-1}
          className="absolute top-full right-0 z-50 mt-3 max-h-[min(85vh,40rem)] w-[min(22rem,calc(100vw-2rem))] overflow-y-auto rounded-[10px] border border-border bg-card outline-none"
        >
          {view === "account" ? (
            <>
              <div className="flex items-center gap-3 border-b border-border px-4 py-3">
                <span
                  aria-hidden="true"
                  className="grid size-9 shrink-0 place-items-center rounded-[6px] border border-border bg-muted text-[0.85rem] font-bold text-strong"
                >
                  {initial}
                </span>
                <div className="min-w-0">
                  <p className="m-0 truncate text-[0.9rem] font-bold text-strong">{name}</p>
                  {user.email ? (
                    <p className="m-0 truncate text-[0.72rem] text-muted-foreground">
                      {user.email}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="p-1">
                {settings ? (
                  <button
                    type="button"
                    onClick={() => setView("settings")}
                    className="flex h-11 w-full items-center gap-2.5 rounded-[6px] px-3 text-left text-[0.85rem] font-medium text-foreground transition-colors hover:bg-muted"
                  >
                    <Settings className="size-4 text-muted-foreground" />
                    Settings
                    <ChevronRight className="ml-auto size-3.5 text-muted-foreground" />
                  </button>
                ) : null}
                <SignOutButton className="h-11 w-full justify-start gap-2.5 px-3 text-[0.85rem] font-medium" />
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 border-b border-border px-2 py-1.5">
                <button
                  ref={backRef}
                  type="button"
                  onClick={() => setView("account")}
                  aria-label="Back to account"
                  className="grid size-9 place-items-center rounded-[6px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <ArrowLeft className="size-4" />
                </button>
                <span className="text-[0.62rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                  Settings
                </span>
              </div>
              {settings ? <SettingsForm initial={settings} /> : null}
            </>
          )}
        </div>
      )}
    </div>
  );
}
