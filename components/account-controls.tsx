import Link from "next/link";

import { AccountMenu } from "@/components/account-menu";
import type { SettingsView } from "@/lib/settings";

/** The two ways in for a visitor, at the same height as the account block. */
const linkClass =
  "inline-flex min-h-11 items-center rounded-[6px] px-2 text-[0.8rem] font-medium text-foreground/75 transition-colors hover:bg-muted hover:text-foreground sm:px-2.5";

type AccountControlsProps = {
  user: { name: string; email?: string | null } | null;
  settings: SettingsView | null;
};

/**
 * The right end of the header: one circular account block for a signed-in
 * student, or the two ways in for a visitor. The controls inside the account
 * block live in `AccountMenu`, shared by the server header and the course
 * workspace so both render the same thing.
 */
export function AccountControls({ user, settings }: AccountControlsProps) {
  if (!user) {
    return (
      <div className="flex items-center gap-1">
        <Link href="/login" className={linkClass}>
          Sign in
        </Link>
        <Link
          href="/signup"
          className="inline-flex min-h-11 items-center rounded-[6px] bg-primary/10 px-2.5 text-[0.8rem] font-medium text-primary transition-colors hover:bg-primary/20 sm:px-3"
        >
          Sign up
        </Link>
      </div>
    );
  }

  return <AccountMenu user={user} settings={settings} />;
}
