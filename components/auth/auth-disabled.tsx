import Link from "next/link";

import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";

/**
 * Shown by /login, /signup and /recover while `AUTH_ENABLED` is false. The
 * forms are still in the tree — they are unreachable — so flipping the flag
 * back restores each page as it was.
 */
export function AuthDisabled({ title }: { title: string }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-14">
      <div className="rounded-[10px] border border-border bg-card p-6 sm:p-8">
        <div className="mb-5 flex flex-col items-center gap-3 text-center">
          <Brand />
          <h1 className="text-[1.25rem] font-bold tracking-tight text-strong">{title}</h1>
        </div>

        <p className="text-[0.85rem] leading-relaxed text-muted-foreground">
          Accounts are switched off while the interface is being worked on. Nothing needs signing
          in — the app opens straight on your courses.
        </p>

        <Button
          className="mt-5 h-11 w-full gap-2"
          render={<Link href="/dashboard" />}
          nativeButton={false}
        >
          Open your courses
        </Button>
      </div>
    </main>
  );
}
