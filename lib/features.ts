/**
 * Accounts switch. `true` restores the full account layer; `false` runs the app
 * on one fixed local account.
 *
 * While `AUTH_ENABLED` is false:
 *
 * - `proxy.ts` stops bouncing /dashboard, /course and /generating to /login,
 * - `getCurrentUser()` and `userDb()` resolve a fixed local account instead of
 *   a session cookie, so every screen and server action just works,
 * - the /login, /signup and /recover pages render a notice instead of forms,
 * - the sign-in / sign-up links are gone from the header,
 * - `signInAction`, `signUpAction` and `recoverAction` refuse at the door.
 *
 * Sign-in, sign-up and recovery all hang off this one flag, so switching them
 * either way is a single edit.
 */
export const AUTH_ENABLED = true;
