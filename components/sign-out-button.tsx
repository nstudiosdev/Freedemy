"use client";

import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { signOutAction } from "@/lib/actions/auth";
import { AUTH_ENABLED } from "@/lib/features";
import { cn } from "@/lib/utils";

/**
 * Sign-out as a real form submit. Base UI's Button defaults to `type="button"`
 * (see `useButton`), so without an explicit `type="submit"` the form never
 * submits — that was why Sign out silently did nothing.
 */
export function SignOutButton({ className }: { className?: string }) {
  // Accounts are off: there is nothing to sign out of.
  if (!AUTH_ENABLED) return null;

  return (
    <form action={signOutAction} className="w-full">
      <Button
        type="submit"
        variant="ghost"
        size="sm"
        aria-label="Sign out"
        className={cn(
          "h-11 min-w-11 gap-1.5 px-2.5 text-[0.8rem] hover:text-foreground sm:px-3",
          className,
        )}
      >
        <LogOut className="size-3.5" />
        <span>Sign out</span>
      </Button>
    </form>
  );
}
