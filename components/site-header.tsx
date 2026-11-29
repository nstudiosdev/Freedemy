import type { ReactNode } from "react";

import { AuthNav } from "@/components/auth-nav";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import type { CurrentUser } from "@/lib/auth";
import { cn } from "@/lib/utils";

type SiteHeaderProps = {
  /** Where this page can take you. Sits left of the rule, before the account. */
  nav?: ReactNode;
  /** This page's own action, e.g. the landing's build prompt. */
  actions?: ReactNode;
  /** Pass the page's already-resolved session to skip a second cookie lookup. */
  user?: CurrentUser | null;
  className?: string;
};

/**
 * The app chrome: a full-bleed bar one step above the desk, closed by a hard
 * hairline. Three zones, left to right — the wordmark, wherever this page can
 * take you, and who you are — with a rule between the destinations and the
 * account so the right-hand run never reads as one list.
 */
export function SiteHeader({ nav, actions, user, className }: SiteHeaderProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b border-strong/80 bg-header transition-colors",
        className,
      )}
    >
      <div className="mx-auto flex min-h-[64px] w-full max-w-[1400px] items-center justify-between gap-3 px-4 py-2.5 sm:px-8">
        <Brand className="min-w-0 shrink-0" />

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {nav ? (
            <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
              {nav}
            </nav>
          ) : null}

          {actions ? <div className="hidden items-center gap-1 sm:flex">{actions}</div> : null}

          {nav || actions ? (
            <span
              aria-hidden="true"
              className="mx-0.5 hidden h-6 w-px shrink-0 bg-strong/20 md:block"
            />
          ) : null}

          <ThemeToggle />
          <AuthNav user={user} />
        </div>
      </div>
    </header>
  );
}
