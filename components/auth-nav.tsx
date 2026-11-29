import { AccountControls } from "@/components/account-controls";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";
import { AUTH_ENABLED } from "@/lib/features";
import { settingsViewFor } from "@/lib/settings";

type AuthNavProps = {
  /** Pass the page's already-resolved session to skip a second cookie lookup. */
  user?: CurrentUser | null;
};

/**
 * Who you are, resolved on the server: the signed-in name, the settings popup
 * and sign-out, or the two ways in for a visitor. Server component — it reads
 * the session cookie on every render, so the header always matches the real
 * session. The controls themselves live in `AccountControls` so the course
 * workspace can render the same cluster from the client.
 */
export async function AuthNav({ user: resolved }: AuthNavProps = {}) {
  // Accounts are off: no sign-in, sign-up, name or sign-out in any header.
  if (!AUTH_ENABLED) return null;

  const user = resolved === undefined ? await getCurrentUser() : resolved;
  const settings = user ? await settingsViewFor(user.id) : null;

  return <AccountControls user={user} settings={settings} />;
}
