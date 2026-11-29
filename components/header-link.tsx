import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type HeaderLinkProps = {
  href: string;
  children: ReactNode;
  className?: string;
};

/**
 * A destination in the header's nav zone. Same height and type size as the
 * account controls beside it, so the rule between the two zones is the only
 * thing that separates them.
 */
export function HeaderLink({ href, children, className }: HeaderLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex min-h-11 items-center rounded-[6px] px-2 text-[0.8rem] font-medium text-foreground transition-colors hover:bg-muted hover:text-primary sm:px-2.5",
        className,
      )}
    >
      {children}
    </Link>
  );
}
